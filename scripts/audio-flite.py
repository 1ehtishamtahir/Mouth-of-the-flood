import ctypes as c,os
lib=c.CDLL('libflite.so.1',mode=c.RTLD_GLOBAL);lib.flite_init()
v=c.CDLL('libflite_cmu_us_slt.so.1').register_cmu_us_slt
v.restype=c.c_void_p
voice=c.c_void_p(v(None))
for i,s in enumerate(['Noor','Pip','Bell','Mill','Jetty','I can see the lighthouse.','We made it. Both of us.','Wait. Did you say that twice?','You sent me into the flood.']):
 lib.flite_text_to_speech(s.encode(),voice,f'{i}.wav'.encode())
