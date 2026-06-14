import {cancelRecording, sendRecording, retryRecording} from 'actions';
import {isRecordingModalVisible, recordingDuration, recordingStatus, recordingError} from 'selectors';

import Root from './root';

const connect = window.ReactRedux.connect;
const bindActionCreators = window.Redux.bindActionCreators;

const mapStateToProps = (state) => {
    return {
        visible: isRecordingModalVisible(state),
        duration: recordingDuration(state),
        status: recordingStatus(state),
        error: recordingError(state),
        channelId: state.entities.channels.currentChannelId,
        rootId: state.views.rhs.selectedPostId,
    };
};

const mapDispatchToProps = (dispatch) => bindActionCreators({
    cancel: cancelRecording,
    send: sendRecording,
    retry: retryRecording,
}, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(Root);
