const combineReducers = window.Redux.combineReducers;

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
import {RecordingStatus} from './constants';

const recordingModalVisible = (state = false, action) => {
    switch (action.type) {
    case OPEN_RECORDING_MODAL:
        return true;
    case CLOSE_RECORDING_MODAL:
        return false;
    default:
        return state;
    }
};

const recordingDuration = (state = 0, action) => {
    switch (action.type) {
    case START_RECORDING:
        return 0;
    case STOP_RECORDING:
        return 0;
    case CANCEL_RECORDING:
        return 0;
    case UPDATE_RECORDING:
        return action.duration;
    default:
        return state;
    }
};

const recordingStatus = (state = RecordingStatus.RECORDING, action) => {
    switch (action.type) {
    case OPEN_RECORDING_MODAL:
    case START_RECORDING:
    case STOP_RECORDING:
    case CANCEL_RECORDING:
        return RecordingStatus.RECORDING;
    case UPLOAD_RECORDING:
        return RecordingStatus.UPLOADING;
    case RECORDING_ERROR:
        return RecordingStatus.ERROR;
    default:
        return state;
    }
};

const recordingError = (state = null, action) => {
    switch (action.type) {
    case RECORDING_ERROR:
        return action.error;
    case OPEN_RECORDING_MODAL:
    case START_RECORDING:
    case UPLOAD_RECORDING:
    case CANCEL_RECORDING:
    case CLOSE_RECORDING_MODAL:
        return null;
    default:
        return state;
    }
};

export default combineReducers({
    recordingModalVisible,
    recordingDuration,
    recordingStatus,
    recordingError,
});
