"""NEXUS Experience 3.5: one camera and one MediaPipe Hand Landmarker model.
Run via START_NEXUS.bat on Windows. All HTTP endpoints are localhost-only.
"""
from __future__ import annotations

import base64
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
import time
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
MODEL = ROOT / 'doctor_strange' / 'hand_landmarker.task'
DOCTOR_DIR = ROOT / 'doctor_strange'
FRAME_FILE = ROOT / '.doctor_frame.jpg'
LOG_FILE = ROOT / 'doctor_runtime.log'
BURST_FILE = ROOT / '.doctor_burst_event'
HOST = '127.0.0.1'
PORT = 8900

class TrackingService:
    """Only owner of webcam (OpenCV) and HandLandmarker (MediaPipe)."""
    def __init__(self):
        self.lock = threading.RLock()
        self.frame = b''
        self.landmarks = []
        self.seq = 0
        self.error = 'Camera is starting'
        self.running = True
        self.thread = threading.Thread(target=self.loop, daemon=True, name='NexusSharedHandTracking')

    def start(self):
        self.thread.start()

    def stop(self):
        self.running = False
        self.thread.join(timeout=3)

    def snapshot(self, include_frame=False):
        with self.lock:
            result = {'ok': bool(self.frame), 'seq': self.seq, 'hands': self.landmarks,
                      'error': self.error, 'model': 'MediaPipe Hand Landmarker (shared)',
                      'camera': 'open' if self.frame else 'waiting'}
            if include_frame:
                result['image'] = base64.b64encode(self.frame).decode('ascii') if self.frame else ''
            return result

    def current_jpg(self):
        with self.lock:
            return self.seq, self.frame

    def loop(self):
        try:
            import cv2
            import mediapipe as mp
            from mediapipe.tasks import python as mp_python
            from mediapipe.tasks.python import vision
        except Exception as exc:
            self.error = 'Missing Python library: ' + str(exc) + '. Run SETUP_FIRST.bat.'
            return
        if not MODEL.is_file():
            self.error = 'Hand model missing: doctor_strange/hand_landmarker.task'
            return
        cap = None
        detector = None
        try:
            base = mp_python.BaseOptions(model_asset_path=str(MODEL))
            options = vision.HandLandmarkerOptions(base_options=base, num_hands=2,
                min_hand_detection_confidence=.58, min_hand_presence_confidence=.55,
                min_tracking_confidence=.56)
            detector = vision.HandLandmarker.create_from_options(options)
            last_error = 0
            while self.running:
                if cap is None or not cap.isOpened():
                    if cap: cap.release()
                    cap = cv2.VideoCapture(0, cv2.CAP_DSHOW if os.name == 'nt' else cv2.CAP_ANY)
                    if not cap.isOpened():
                        cap.release()
                        cap = cv2.VideoCapture(0)
                    if not cap.isOpened():
                        with self.lock:
                            self.error = 'Unable to open camera 0. Close Zoom, Teams or another camera app.'
                            self.frame = b''
                            self.landmarks = []
                        time.sleep(3)
                        continue
                    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                    cap.set(cv2.CAP_PROP_FPS, 20)
                tick = time.monotonic()
                ok, img = cap.read()
                if not ok:
                    with self.lock:
                        self.error = 'Camera read failed; reconnecting'
                        self.frame = b''
                        self.landmarks = []
                    cap.release()
                    cap = None
                    time.sleep(.5)
                    continue
                img = cv2.flip(img, 1)
                rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
                try:
                    result = detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
                    points = [[{'x':p.x,'y':p.y,'z':p.z} for p in hand] for hand in (result.hand_landmarks or [])]
                except Exception as exc:
                    points = []
                    if tick - last_error > 4:
                        print('Tracker warning:', exc, flush=True)
                        last_error = tick
                success, encoded = cv2.imencode('.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 70])
                if success:
                    with self.lock:
                        self.seq += 1
                        self.landmarks = points
                        self.frame = encoded.tobytes()
                        self.error = ''
                time.sleep(max(0, .052-(time.monotonic()-tick)))
        except Exception as exc:
            with self.lock:
                self.error = 'Tracker failed: ' + str(exc)
                self.frame = b''
            print(self.error, flush=True)
        finally:
            if cap is not None: cap.release()
            if detector is not None: detector.close()

tracking = TrackingService()

class DoctorController:
    def __init__(self):
        self.lock = threading.RLock()
        self.process = None
        self.log = None
        self.last_error = ''
    def status(self):
        with self.lock:
            p=self.process
            running=p is not None and p.poll() is None
            return {'running': running, 'exit_code': None if p is None else p.poll(),
                    'error': self.last_error if not running else ''}
    def start(self):
        with self.lock:
            if self.process is not None and self.process.poll() is None:
                return {'ok': True, 'already_running': True}
            try: FRAME_FILE.unlink(missing_ok=True); BURST_FILE.unlink(missing_ok=True)
            except OSError: pass
            if not DOCTOR_DIR.joinpath('main.py').is_file():
                return {'ok': False, 'error': 'doctor_strange/main.py missing'}
            if not tracking.snapshot()['ok']:
                return {'ok': False, 'error': 'Shared camera not yet ready: '+tracking.snapshot()['error']}
            try:
                self.log=open(LOG_FILE,'w',encoding='utf-8',buffering=1)
                env=os.environ.copy()
                env['NEXUS_FRAME_PATH']=str(FRAME_FILE)
                env['NEXUS_BURST_PATH']=str(BURST_FILE)
                env['NEXUS_SHARED_URL']=f'http://{HOST}:{PORT}/api/tracking/state'
                self.process=subprocess.Popen([sys.executable,'-u','main.py','--nexus-web','--nexus-shared'],
                    cwd=DOCTOR_DIR, stdout=self.log, stderr=subprocess.STDOUT, env=env)
                return {'ok': True}
            except Exception as exc:
                self.last_error=str(exc)
                if self.log: self.log.close(); self.log=None
                return {'ok': False, 'error': self.last_error}
    def stop(self):
        with self.lock:
            p=self.process
            if p is not None and p.poll() is None:
                p.terminate()
                try: p.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    p.kill();p.wait(timeout=2)
            self.process=None
            if self.log: self.log.close();self.log=None
            try: FRAME_FILE.unlink(missing_ok=True); BURST_FILE.unlink(missing_ok=True)
            except OSError: pass
            return {'ok':True}

doctor=DoctorController()

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)
    def reply(self,body,code=200):
        payload=json.dumps(body,separators=(',',':')).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(payload)))
        self.end_headers();self.wfile.write(payload)
    def do_GET(self):
        path=urlsplit(self.path).path
        if path=='/api/version': return self.reply({'app':'NEXUS Experience','version':'3.5','port':PORT,'nebula':'LOCAL-CANVAS-NO-CDN','running':True})
        if path=='/api/tracking/landmarks': return self.reply(tracking.snapshot())
        if path=='/api/tracking/state': return self.reply(tracking.snapshot(True))
        if path=='/api/tracking/stream': return self.stream(lambda:tracking.current_jpg())
        if path=='/api/doctor/status':
            state=doctor.status()
            if not state['running'] and state['exit_code'] not in (None,0):
                try: state['log_tail']=LOG_FILE.read_text(encoding='utf-8',errors='replace')[-900:]
                except OSError: pass
            return self.reply(state)
        if path=='/api/doctor/burst':
            try: event=int(BURST_FILE.read_text(encoding='utf-8').strip())
            except (OSError,ValueError): event=0
            return self.reply({'event':event,'running':doctor.status()['running']})
        if path=='/api/doctor/stream':
            seq=0
            def frame():
                nonlocal seq
                try:
                    s=FRAME_FILE.stat().st_mtime_ns
                    if s!=seq:
                        seq=s
                        return s,FRAME_FILE.read_bytes()
                except FileNotFoundError: pass
                return seq,b''
            return self.stream(frame,check=lambda:doctor.status()['running'])
        if path.startswith('/api/'):
            return self.reply({'ok':False,'error':'Unknown endpoint'},404)
        return super().do_GET()
    def do_POST(self):
        origin=self.headers.get('Origin','')
        if origin and origin not in (f'http://{HOST}:{PORT}',f'http://localhost:{PORT}'):
            return self.reply({'ok':False,'error':'Forbidden origin'},403)
        path=urlsplit(self.path).path
        if path=='/api/doctor/start': return self.reply(doctor.start())
        if path=='/api/doctor/stop': return self.reply(doctor.stop())
        return self.reply({'ok':False,'error':'Unknown endpoint'},404)
    def stream(self,get_frame,check=lambda:True):
        self.send_response(200)
        self.send_header('Content-Type','multipart/x-mixed-replace; boundary=nexusframe')
        self.send_header('Cache-Control','no-cache, no-store, must-revalidate')
        self.send_header('Connection','close')
        self.end_headers()
        last=-1
        try:
            while tracking.running and check():
                seq,data=get_frame()
                if data and seq!=last:
                    last=seq
                    self.wfile.write(b'--nexusframe\r\nContent-Type: image/jpeg\r\n')
                    self.wfile.write(f'Content-Length: {len(data)}\r\n\r\n'.encode())
                    self.wfile.write(data+b'\r\n')
                    self.wfile.flush()
                time.sleep(.065)
        except (BrokenPipeError,ConnectionResetError,OSError): pass
    def end_headers(self):
        self.send_header('Cache-Control','no-store, max-age=0')
        super().end_headers()
    def log_message(self,fmt,*args):
        if not self.path.startswith('/api/'):
            super().log_message(fmt,*args)

if __name__=='__main__':
    try:
        server=ThreadingHTTPServer((HOST,PORT),Handler)
    except OSError as exc:
        print('ERROR: NEXUS 3.0 could not start on port', PORT, ':', exc, flush=True)
        print('Close any other NEXUS 3.0 window, then retry.', flush=True)
        sys.exit(1)
    server.daemon_threads=True
    tracking.start()
    print('\nNEXUS EXPERIENCE 3.0 | CONFIRMED LOCAL PARTICLE ENGINE')
    print(f'http://{HOST}:{PORT}/')
    print('NEW VERSION: 3.0 | PORT: 8900 | LOCAL PARTICLE ENGINE')
    print('One webcam • One Python Hand Landmarker • Two experiences')
    print('Keep this window open. Ctrl+C to stop.\n')
    try:
        webbrowser.open(f'http://{HOST}:{PORT}/')
        server.serve_forever(poll_interval=.35)
    except KeyboardInterrupt: pass
    finally:
        doctor.stop()
        tracking.stop()
        server.server_close()
