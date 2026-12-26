from pathlib import Path

speech_path = Path("node_modules/@capacitor-community/speech-recognition/android/src/main/java/com/getcapacitor/community/speechrecognition/SpeechRecognition.java")
if not speech_path.exists():
    raise SystemExit(f"Speech recognition source not found: {speech_path}")
s = speech_path.read_text()

old = """    public void stop(final PluginCall call) {
        try {
            stopListening();
        } catch (Exception ex) {
            call.reject(ex.getLocalizedMessage());
        }
    }"""
new = """    public void stop(final PluginCall call) {
        try {
            stopListening();
            call.resolve();
        } catch (Exception ex) {
            call.reject(ex.getLocalizedMessage());
        }
    }"""
if old not in s:
    raise SystemExit("SpeechRecognition.stop() did not match the expected 7.0.1 source")
s = s.replace(old, new, 1)

old = """                        if (speechRecognizer != null) {
                            speechRecognizer.cancel();
                            speechRecognizer.destroy();
                            speechRecognizer = null;
                        }

                        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(bridge.getActivity());"""
new = """                        previousPartialResults = new JSONArray();
                        if (speechRecognizer != null) {
                            try { speechRecognizer.cancel(); } catch (Exception ignored) {}
                            try { speechRecognizer.destroy(); } catch (Exception ignored) {}
                            speechRecognizer = null;
                        }

                        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(bridge.getActivity());"""
if old not in s:
    raise SystemExit("SpeechRecognition.beginListening() did not match the expected 7.0.1 source")
s = s.replace(old, new, 1)

old = """    private void stopListening() {
        bridge
            .getWebView()
            .post(() -> {
                try {
                    SpeechRecognition.this.lock.lock();
                    if (SpeechRecognition.this.listening) {
                        speechRecognizer.stopListening();
                        SpeechRecognition.this.listening(false);
                    }
                } catch (Exception ex) {
                    throw ex;
                } finally {
                    SpeechRecognition.this.lock.unlock();
                }
            });
    }"""
new = """    private void stopListening() {
        bridge
            .getWebView()
            .post(() -> {
                try {
                    SpeechRecognition.this.lock.lock();
                    if (speechRecognizer != null) {
                        try { speechRecognizer.cancel(); } catch (Exception ignored) {}
                        try { speechRecognizer.destroy(); } catch (Exception ignored) {}
                        speechRecognizer = null;
                    }
                    SpeechRecognition.this.listening(false);
                    previousPartialResults = new JSONArray();
                } finally {
                    SpeechRecognition.this.lock.unlock();
                }
            });
    }"""
if old not in s:
    raise SystemExit("SpeechRecognition.stopListening() did not match the expected 7.0.1 source")
s = s.replace(old, new, 1)

old = """                        SpeechRecognition.this.listening(false);

                        JSObject ret = new JSObject();"""
new = """                        // End of speech is not the final result. Keep the recognizer alive
                        // until onResults/onError so Android can deliver its final transcript.
                        SpeechRecognition.this.listening(false);

                        JSObject ret = new JSObject();"""
if old not in s:
    raise SystemExit("SpeechRecognition.onEndOfSpeech() did not match the expected 7.0.1 source")
s = s.replace(old, new, 1)

old = """        @Override
        public void onResults(Bundle results) {
            ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);

            try {
                JSArray jsArray = new JSArray(matches);

                if (this.call != null) {
                    if (!this.partialResults) {
                        this.call.resolve(new JSObject().put("status", "success").put("matches", jsArray));
                    } else {
                        JSObject ret = new JSObject();
                        ret.put("matches", jsArray);
                        notifyListeners("partialResults", ret);
                    }
                }
            } catch (Exception ex) {
                this.call.resolve(new JSObject().put("status", "error").put("message", ex.getMessage()));
            }
        }"""
new = """        @Override
        public void onResults(Bundle results) {
            ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);

            try {
                JSArray jsArray = new JSArray(matches);
                if (this.call != null) {
                    if (!this.partialResults) {
                        this.call.resolve(new JSObject().put("status", "success").put("matches", jsArray));
                    } else {
                        JSObject ret = new JSObject();
                        ret.put("matches", jsArray);
                        notifyListeners("partialResults", ret);
                        // Also resolve the original call with the final result.
                        this.call.resolve(new JSObject().put("status", "success").put("matches", jsArray));
                    }
                }
            } catch (Exception ex) {
                if (this.call != null) this.call.reject(ex.getMessage());
            } finally {
                this.call = null;
                releaseRecognizer();
            }
        }

        private void releaseRecognizer() {
            bridge.getWebView().post(() -> {
                try {
                    SpeechRecognition.this.lock.lock();
                    SpeechRecognition.this.listening(false);
                    if (speechRecognizer != null) {
                        try { speechRecognizer.cancel(); } catch (Exception ignored) {}
                        try { speechRecognizer.destroy(); } catch (Exception ignored) {}
                        speechRecognizer = null;
                    }
                    previousPartialResults = new JSONArray();
                } finally {
                    SpeechRecognition.this.lock.unlock();
                }
            });
        }"""
if old not in s:
    raise SystemExit("SpeechRecognition.onResults() did not match the expected 7.0.1 source")
s = s.replace(old, new, 1)

old = """            bridge.getWebView().post(() -> {
                try {
                    SpeechRecognition.this.lock.lock();
                    SpeechRecognition.this.listening(false);
                    if (speechRecognizer != null) {
                        try { speechRecognizer.cancel(); } catch (Exception ignored) {}
                        try { speechRecognizer.destroy(); } catch (Exception ignored) {}
                        speechRecognizer = null;
                    }
                    previousPartialResults = new JSONArray();
                    JSObject ret = new JSObject();
                    ret.put("status", "stopped");
                    SpeechRecognition.this.notifyListeners(LISTENING_EVENT, ret);
                } finally {
                    SpeechRecognition.this.lock.unlock();
                }
            });"""
new = """            bridge.getWebView().post(() -> {
                try {
                    SpeechRecognition.this.lock.lock();
                    SpeechRecognition.this.listening(false);
                    if (speechRecognizer != null) {
                        try { speechRecognizer.cancel(); } catch (Exception ignored) {}
                        try { speechRecognizer.destroy(); } catch (Exception ignored) {}
                        speechRecognizer = null;
                    }
                    previousPartialResults = new JSONArray();
                    JSObject ret = new JSObject();
                    ret.put("status", "stopped");
                    SpeechRecognition.this.notifyListeners(LISTENING_EVENT, ret);
                } finally {
                    SpeechRecognition.this.lock.unlock();
                }
            });"""
if old not in s:
    raise SystemExit("SpeechRecognition.onError cleanup block did not match")
# keep the existing robust onError block; only ensure released calls are not touched later
# no replacement needed here
s=s.replace(old,old,1)


old = """        @Override
        public void onError(int error) {
            SpeechRecognition.this.stopListening();
            String errorMssg = getErrorText(error);

            if (this.call != null) {
                call.reject(errorMssg);
            }
        }"""
new = """        @Override
        public void onError(int error) {
            final boolean benign =
                error == SpeechRecognizer.ERROR_NO_MATCH
                || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                || error == SpeechRecognizer.ERROR_CLIENT;

            bridge.getWebView().post(() -> {
                try {
                    SpeechRecognition.this.lock.lock();
                    SpeechRecognition.this.listening(false);
                    if (speechRecognizer != null) {
                        try { speechRecognizer.cancel(); } catch (Exception ignored) {}
                        try { speechRecognizer.destroy(); } catch (Exception ignored) {}
                        speechRecognizer = null;
                    }
                    previousPartialResults = new JSONArray();
                    JSObject ret = new JSObject();
                    ret.put("status", "stopped");
                    SpeechRecognition.this.notifyListeners(LISTENING_EVENT, ret);
                } finally {
                    SpeechRecognition.this.lock.unlock();
                }
            });

            // partialResults resolves start() immediately; rejecting that released call corrupts the bridge.
            if (this.call != null && !this.partialResults && !benign) {
                this.call.reject(getErrorText(error));
            }
            this.call = null;
        }"""
if old not in s:
    raise SystemExit("SpeechRecognition.onError() did not match the expected 7.0.1 source")
s = s.replace(old, new, 1)
speech_path.write_text(s)

main_path = Path("android/app/src/main/java/com/dagamobile10/daga/MainActivity.java")
if not main_path.exists():
    raise SystemExit(f"Capacitor MainActivity not found: {main_path}")
main = main_path.read_text()
if "getBridge().getWebView().canGoBack()" not in main:
    if "public class MainActivity extends BridgeActivity {" not in main:
        raise SystemExit("MainActivity declaration did not match the expected Capacitor template")
    main = main.replace(
        "public class MainActivity extends BridgeActivity {",
        """public class MainActivity extends BridgeActivity {
    @Override
    public void onBackPressed() {
        if (getBridge() != null && getBridge().getWebView() != null
                && getBridge().getWebView().canGoBack()) {
            getBridge().getWebView().goBack();
            return;
        }
        super.onBackPressed();
    }""",
        1,
    )
    main_path.write_text(main)

print("Patched native speech session cleanup/restart and Android WebView back navigation.")
