import request from 'superagent';
import {Client4} from 'mattermost-redux/client';

import {getPluginURL} from '../utils.js';

import Recorder from './recorder.js';

export default class Client {
    constructor() {
        this._onUpdate = null;
        this.timerID = null;
        this._recording = null;
        this._ready = null;
        this.recorder = new Recorder({
            workerURL: `${getPluginURL()}/public/recorder.worker.js`,
        });
        this.recorder.on('maxduration', () => {
            this._clearTimer();
            this.recorder.stop().then((recording) => {
                this._recording = recording;
                if (this._onUpdate) {
                    this._onUpdate(0);
                }
            }).catch(() => null);
        });
    }

    // Fetches config and initializes the recorder, memoizing the promise so the
    // recorder is initialized at most once. If init fails (e.g. the /config call
    // fails), the cached promise is cleared so the next start can retry instead of
    // permanently surfacing "Recorder is not initialized".
    _ensureReady() {
        if (!this._ready) {
            this._ready = request.get(`${getPluginURL()}/config`).
                accept('application/json').
                then((res) => this.recorder.init({
                    maxDuration: parseInt(res.body.VoiceMaxDuration, 10),
                    bitRate: parseInt(res.body.VoiceAudioBitrate, 10),
                })).
                catch((err) => {
                    this._ready = null;
                    throw err;
                });
        }
        return this._ready;
    }

    _clearTimer() {
        if (this.timerID) {
            clearInterval(this.timerID);
            this.timerID = null;
        }
    }

    startRecording(channelId, rootId) {
        this.channelId = channelId || null;
        this.rootId = rootId || null;
        this._recording = null;
        return this._ensureReady().
            then(() => this.recorder.start()).
            then(() => {
                this._clearTimer();
                this.timerID = setInterval(() => {
                    if (this._onUpdate && this.recorder.startTime) {
                        this._onUpdate(new Date().getTime() - this.recorder.startTime);
                    }
                }, 200);
            });
    }

    stopRecording() {
        this._clearTimer();
        this._onUpdate = null;
        return this.recorder.stop();
    }

    cancelRecording() {
        this._clearTimer();
        this._onUpdate = null;
        this._recording = null;
        return this.recorder.cancel();
    }

    _sendRecording({channelId, rootId, recording}) {
        const filename = `${new Date().getTime() - recording.duration}.mp3`;

        return request.
            post(Client4.getFilesRoute()).
            set(Client4.getOptions({method: 'post'}).headers).
            attach('files', recording.blob, filename).
            field('channel_id', channelId).
            accept('application/json').then((res) => {
                const data = {
                    channel_id: channelId,
                    root_id: rootId,
                    message: 'Voice Message',
                    type: 'custom_voice',
                    props: {
                        fileId: res.body.file_infos[0].id,
                        duration: recording.duration,
                    },
                };
                return request.post(Client4.getPostsRoute()).
                    set(Client4.getOptions({method: 'post'}).headers).
                    send(data).
                    accept('application/json');
            });
    }

    sendRecording(channelId, rootId) {
        this._clearTimer();

        if (!this.channelId && !channelId) {
            return Promise.reject(new Error('channel id is required'));
        }
        const cId = this.channelId ? this.channelId : channelId;
        const rId = !this.channelId && rootId ? rootId : this.rootId;

        // Capture the recording once and retain it, so a failed upload can be
        // retried without re-recording (and without calling recorder.stop twice).
        const ensureRecording = this._recording ? Promise.resolve(this._recording) :
            this.recorder.stop().then((recording) => {
                this._recording = recording;
                return recording;
            });

        return ensureRecording.then((recording) => this._sendRecording({
            channelId: cId,
            rootId: rId,
            recording,
        }));
    }

    on(type, cb) {
        if (type === 'update') {
            this._onUpdate = cb;
        }
    }
}
