const fs = require('fs');
const path = require('path');

async function main() {
  const appName = (process.env.APP_NAME || 'My Web App').trim().slice(0, 40);
  const packageId = (process.env.PACKAGE_ID || 'com.builder.webapp').trim().toLowerCase();
  const targetUrl = (process.env.TARGET_URL || '').trim();
  const iconUrl = (process.env.ICON_URL || '').trim();
  const buildMode = (process.env.BUILD_MODE || 'url').trim();

  // Package ID validation (Gradle crash aur injection rokne ke liye)
  const pkgRegex = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
  if (!pkgRegex.test(packageId)) {
    throw new Error(`Invalid Package ID: ${packageId}`);
  }

  // Capacitor config object
  const config = {
    appId: packageId,
    appName: appName,
    webDir: 'www'
  };

  // Phase 1: URL-to-APK mode
  if (buildMode === 'url') {
    if (!/^https?:\/\/.+/i.test(targetUrl)) {
      throw new Error('Valid http ya https URL zaroori hai.');
    }
    config.server = {
      url: targetUrl,
      cleartext: targetUrl.startsWith('http://')
    };
  }

  fs.writeFileSync(
    path.join(process.cwd(), 'capacitor.config.json'),
    JSON.stringify(config, null, 2)
  );

  // Icon folder tayar karna
  const resourcesDir = path.join(process.cwd(), 'resources');
  fs.mkdirSync(resourcesDir, { recursive: true });
  const iconDest = path.join(resourcesDir, 'icon.png');

  let iconDownloaded = false;
  if (/^https?:\/\/.+/i.test(iconUrl)) {
    try {
      const res = await fetch(iconUrl);
      if (res.ok) {
        const buffer = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(iconDest, buffer);
        iconDownloaded = true;
      }
    } catch (err) {
      console.warn('Custom icon download fail hua, default icon use hoga.');
    }
  }

  if (!iconDownloaded) {
    const defaultIconPath = path.join(process.cwd(), 'assets', 'default-icon.png');
    if (fs.existsSync(defaultIconPath)) {
      fs.copyFileSync(defaultIconPath, iconDest);
    } else {
      throw new Error('Default icon assets/default-icon.png missing hai.');
    }
  }

  console.log(`Config ready: ${appName} (${packageId})`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
