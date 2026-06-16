import {cancelRecording, sendRecording, retryRecording} from 'actions';
import {isRecordingModalVisible, recordingDuration, recordingStatus, recordingError} from 'selectors';

import Root from './root';

const connect = window.ReactRedux.connect;
const bindActionCreators = window.Redux.bindActionCreators;

const mapStateToProps = (state) => {
    const channelId = state.entities.channels.currentChannelId;

    // Only thread the voice message when an RHS thread is actually open AND its
    // root post lives in the channel we're posting to. currentChannelId and
    // rhs.selectedPostId are independent globals: a thread left open from another
    // channel would otherwise pair channel B's channel_id with channel A's root_id,
    // which the server rejects with "Invalid ChannelId for RootId parameter" (400).
    // An empty root_id always posts to the channel root and is always valid.
    const rhs = state.views.rhs;
    const selectedPostId = rhs && rhs.isSidebarOpen ? rhs.selectedPostId : '';
    const rootPost = selectedPostId ? state.entities.posts.posts[selectedPostId] : null;
    const rootId = rootPost && rootPost.channel_id === channelId ? selectedPostId : '';

    return {
        visible: isRecordingModalVisible(state),
        duration: recordingDuration(state),
        status: recordingStatus(state),
        error: recordingError(state),
        channelId,
        rootId,
    };
};

const mapDispatchToProps = (dispatch) => bindActionCreators({
    cancel: cancelRecording,
    send: sendRecording,
    retry: retryRecording,
}, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(Root);
