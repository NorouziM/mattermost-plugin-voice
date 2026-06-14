import {
    OPEN_RECORDING_MODAL,
    CLOSE_RECORDING_MODAL,
    START_RECORDING,
    STOP_RECORDING,
    CANCEL_RECORDING,
    UPDATE_RECORDING,
    UPLOAD_RECORDING,
    RECORDING_ERROR,
} from './action_types';
import {RecordingErrorPhase} from './constants';
import {recordingError as getRecordingError} from './selectors';

let Client = null;

const openRecordingModal = () => (dispatch) => {
    dispatch({
        type: OPEN_RECORDING_MODAL,
    });
};

const closeRecordingModal = () => (dispatch) => {
    dispatch({
        type: CLOSE_RECORDING_MODAL,
    });
};

// Turn a thrown error into a user-readable message. The most common cause is a
// denied microphone permission, which surfaces as a DOMException with a known name.
const describeError = (phase, error) => {
    let reason;
    if (error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) {
        reason = 'Microphone access was denied. Please allow microphone access and try again.';
    } else if (error && (error.name === 'NotFoundError' || error.name === 'NotReadableError')) {
        reason = 'No microphone is available. Please check your audio input device.';
    } else {
        reason = (error && error.message) || 'An unexpected error occurred.';
    }

    if (phase === RecordingErrorPhase.START) {
        return `Could not start recording. ${reason}`;
    }
    return `Could not send the voice message. ${reason}`;
};

const failRecording = (phase, error) => (dispatch) => {
    dispatch({
        type: RECORDING_ERROR,
        error: {
            phase,
            message: describeError(phase, error),
        },
    });
};

export const cancelRecording = () => (dispatch) => {
    dispatch({
        type: CANCEL_RECORDING,
    });
    if (Client) {
        // The recorder may already be stopped (e.g. cancel after an upload error);
        // swallow that so cancel always closes the modal cleanly.
        Client.cancelRecording().catch(() => null);
    }
    closeRecordingModal()(dispatch);
};

export const sendRecording = (channelId, rootId) => (dispatch) => {
    if (!Client) {
        return Promise.resolve();
    }

    // Keep the modal open and show an uploading state until the request settles.
    dispatch({
        type: UPLOAD_RECORDING,
    });

    return Client.sendRecording(channelId, rootId).then(() => {
        dispatch({
            type: STOP_RECORDING,
        });
        closeRecordingModal()(dispatch);
    }).catch((err) => {
        // The blob is retained in the client, so the user can retry without re-recording.
        failRecording(RecordingErrorPhase.SEND, err)(dispatch);
    });
};

export const recordVoiceMessage = (channelId, rootId, client) => (dispatch) => {
    if (client) {
        Client = client;
    }
    if (!Client) {
        return;
    }

    openRecordingModal()(dispatch);
    dispatch({
        type: START_RECORDING,
    });

    Client.on('update', (duration) => {
        dispatch({
            type: UPDATE_RECORDING,
            duration,
        });
    });

    Client.startRecording(channelId, rootId).catch((err) => {
        failRecording(RecordingErrorPhase.START, err)(dispatch);
    });
};

// Re-runs whichever step failed: a failed send reuses the retained recording,
// a failed start asks for the microphone again.
export const retryRecording = (channelId, rootId) => (dispatch, getState) => {
    const error = getRecordingError(getState());

    if (error && error.phase === RecordingErrorPhase.SEND) {
        return sendRecording(channelId, rootId)(dispatch);
    }
    return recordVoiceMessage(channelId, rootId)(dispatch, getState);
};
