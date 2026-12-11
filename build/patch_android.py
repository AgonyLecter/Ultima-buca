# Configura il progetto Android: orizzontale, schermo intero, icona, versione.
import os, re, shutil, sys
from PIL import Image
run = os.environ.get('RUN', '1')
A = 'android/app/src/main'
m = open(f'{A}/AndroidManifest.xml').read()
m = m.replace('<activity', '<activity android:screenOrientation="sensorLandscape"', 1)
open(f'{A}/AndroidManifest.xml', 'w').write(m)
java = f'{A}/java/com/agonyapp/foul/MainActivity.java'
open(java, 'w').write('''package com.agonyapp.foul;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    hide();
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hide(); }
  @Override public void onResume() { super.onResume(); hide(); }
  private void hide() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
      | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
      | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
  }
}
''')
# icone
src = Image.open('build/icon.png').convert('RGB')
shutil.rmtree(f'{A}/res/mipmap-anydpi-v26', ignore_errors=True)
for d, s in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    p = f'{A}/res/mipmap-{d}'; os.makedirs(p, exist_ok=True)
    for f in os.listdir(p): os.remove(os.path.join(p, f))
    im = src.resize((s, s), Image.LANCZOS)
    im.save(f'{p}/ic_launcher.png'); im.save(f'{p}/ic_launcher_round.png'); im.save(f'{p}/ic_launcher_foreground.png')
# splash nero
for root, _, files in os.walk(f'{A}/res'):
    for f in files:
        if f.startswith('splash') and f.endswith('.png'):
            Image.new('RGB', Image.open(os.path.join(root, f)).size, (0, 0, 0)).save(os.path.join(root, f))
# versione
g = open('android/app/build.gradle').read()
g = re.sub(r'versionCode \d+', f'versionCode {run}', g)
g = re.sub(r'versionName "[^"]*"', f'versionName "0.1.{run}"', g)
open('android/app/build.gradle', 'w').write(g)
print('Android configurato, versione 0.1.' + run)
