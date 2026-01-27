import { create } from 'zustand';

interface DeviceState {
  cameras: MediaDeviceInfo[]
  cameraStream: MediaStream | null
  currentCameraId: string | null

  loadCameras: () => Promise<void>
  startCamera: (deviceId: string) => Promise<void>
  stopCamera: () => void
  
  mics: MediaDeviceInfo[]
  micStream: MediaStream | null
  currentMicId: string | null

  loadMics: () => Promise<void>
  startMic: (deviceId: string) => Promise<void>
  stopMic: () => void
  setMicId: (deviceId: string) => void
};

export const mediaDeviceStore = create<DeviceState>((set, get) => ({
  cameras: [],
  cameraStream: null,
  currentCameraId: null,

  loadCameras: async() => {
    try {
      await navigator.mediaDevices.getUserMedia({ video: true })
  
      const devices = await navigator.mediaDevices.enumerateDevices()
  
      const videoDevices = devices.filter(
        device => device.kind === 'videoinput'
      )
  
      set({ cameras: videoDevices })
    } catch (error) {
      console.error('카메라 로드 실패', error)
    }
  },

  startCamera: async (deviceId: string) => {
    try {
      const { cameraStream } = get()
  
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
  
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: { exact: deviceId },
        },
      })
      set({
        cameraStream: stream,
        currentCameraId: deviceId,
      })
    } catch (error) {
      console.error('카메라 시작 실패', error)
    }
  },

  stopCamera: () => {
    const { cameraStream } = get()

    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop())
    }

    set({
      cameraStream: null,
      currentCameraId: null,
    })
  },

  mics: [],
  micStream: null,
  currentMicId: null,

  loadMics: async() => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true })
  
      const devices = await navigator.mediaDevices.enumerateDevices()
  
      const audioDevices = devices.filter(
        device => device.kind === 'audioinput'
      )
  
      set({ mics: audioDevices })
    } catch (error) {
      console.error('마이크 로드 실패', error)
    }
  },

  startMic: async (deviceId: string) => {
    try {
      const { micStream } = get()
  
      if (micStream) {
        micStream.getTracks().forEach(track => track.stop())
      }
  
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: { exact: deviceId },
        },
      })
      set({
        micStream: stream,
      })
    } catch (error) {
      console.error('마이크 시작 실패', error)
    }
  },

  stopMic: () => {
    const { micStream } = get()

    if (micStream) {
      micStream.getTracks().forEach(track => track.stop())
    }

    set({
      micStream: null,
      currentMicId: null,
    })
  },

  setMicId: async (deviceId: string) => {
    set({
      currentMicId: deviceId,
    })
  },
}));
