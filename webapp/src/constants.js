// Lifecycle of the recording modal. Drives which view the Root modal renders.
export const RecordingStatus = {
    RECORDING: 'recording',
    UPLOADING: 'uploading',
    ERROR: 'error',
};

// Which step failed, so a retry knows whether to restart capture or re-send.
export const RecordingErrorPhase = {
    START: 'start',
    SEND: 'send',
};
