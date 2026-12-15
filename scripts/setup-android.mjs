import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit', cwd: rootDir });
}

// 1. 如果还没有 android 目录（如仅上传了轻量源码到 GitHub），自动生成原生工程
if (!fs.existsSync(androidDir)) {
  run('npx cap add android');
} else {
  run('npx cap sync android');
}

// 2. 自动注入安卓原生权限（GPS真实记车位、拍照记车位、马达震动反馈、蓝牙OBD准备）
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const permissions = [
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.VIBRATE',
    'android.permission.CAMERA',
    'android.permission.BLUETOOTH',
    'android.permission.BLUETOOTH_ADMIN',
    'android.permission.BLUETOOTH_SCAN',
    'android.permission.BLUETOOTH_CONNECT',
  ];

  const missingTags = permissions
    .filter((p) => !xml.includes(p))
    .map((p) => `    <uses-permission android:name="${p}" />`)
    .join('\n');

  if (missingTags) {
    xml = xml.replace(
      '<uses-permission android:name="android.permission.INTERNET" />',
      `<uses-permission android:name="android.permission.INTERNET" />\n${missingTags}\n    <uses-feature android:name="android.hardware.camera" android:required="false" />`
    );
    fs.writeFileSync(manifestPath, xml, 'utf8');
    console.log('✓ 已注入安卓 GPS、相机、震动与蓝牙 OBD 权限');
  }
}

// 3. 定制领克02专属暗夜黑橙桌面 App 图标 (Android Adaptive Icon)
const bgColorPath = path.join(
  androidDir,
  'app',
  'src',
  'main',
  'res',
  'values',
  'ic_launcher_background.xml'
);
if (fs.existsSync(bgColorPath)) {
  fs.writeFileSync(
    bgColorPath,
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#090D16</color>
</resources>
`,
    'utf8'
  );
}

const fgIconPath = path.join(
  androidDir,
  'app',
  'src',
  'main',
  'res',
  'drawable-v24',
  'ic_launcher_foreground.xml'
);
if (fs.existsSync(fgIconPath)) {
  fs.writeFileSync(
    fgIconPath,
    `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <!-- 领克都市暗夜底环 -->
    <path
        android:fillColor="#111827"
        android:pathData="M54,22 A32,32 0 1,1 54,86 A32,32 0 1,1 54,22 Z" />
    <!-- 能量橙竞速外圈弧 -->
    <path
        android:fillColor="#00000000"
        android:strokeColor="#F97316"
        android:strokeWidth="3.2"
        android:strokeLineCap="round"
        android:pathData="M30,44 C36,28 72,28 78,44" />
    <!-- 领克02 宽体轿跑前脸剪影 -->
    <path
        android:fillColor="#1E40AF"
        android:pathData="M31,58 C33,49 41,46 54,46 C67,46 75,49 77,58 L79,69 C79,73 75,75 70,75 L38,75 C33,75 29,73 29,69 Z" />
    <!-- 北极之光双纵置 LED 日行灯 -->
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FEF08A"
        android:strokeWidth="2.8"
        android:strokeLineCap="round"
        android:pathData="M36,48 L34,55 M40,49 L38,55 M72,48 L74,55 M68,49 L70,55" />
    <!-- 都市天际贯穿格栅与能量橙前唇 -->
    <path
        android:fillColor="#070A10"
        android:pathData="M35,60 L73,60 L72,65 L36,65 Z" />
    <path
        android:fillColor="#00000000"
        android:strokeColor="#F97316"
        android:strokeWidth="2.6"
        android:strokeLineCap="round"
        android:pathData="M38,72 L70,72" />
</vector>
`,
    'utf8'
  );
  console.log('✓ 已生成领克02 专属暗夜能量橙桌面图标');
}

// 4. 沉浸式深色状态栏与导航栏适配
const stylesPath = path.join(androidDir, 'app', 'src', 'main', 'res', 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let stylesXml = fs.readFileSync(stylesPath, 'utf8');
  if (!stylesXml.includes('android:statusBarColor')) {
    stylesXml = stylesXml.replace(
      '<item name="android:background">@null</item>',
      `<item name="android:background">@null</item>
        <item name="android:statusBarColor">#070A10</item>
        <item name="android:navigationBarColor">#0B0F19</item>`
    );
    fs.writeFileSync(stylesPath, stylesXml, 'utf8');
    console.log('✓ 已配置安卓沉浸式深色状态栏');
  }
}

console.log('✓ 安卓原生工程配置全部就绪！');
