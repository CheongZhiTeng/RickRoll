// Keep Expo's debug configuration for development, never for release.
// Sign the finished APK in a separate step so Gradle never receives secrets.
const fs = require('node:fs');
const gradle = 'android/app/build.gradle';
const source = fs.readFileSync(gradle,'utf8');
const block = /(buildTypes\s*\{[\s\S]*?release\s*\{[^{}]*?)signingConfig signingConfigs\.debug/;
if (!block.test(source)) throw Error('Expo template changed: audit release signing');
fs.writeFileSync(gradle, source.replace(block,'$1signingConfig null'));
const wrapper = 'android/gradle/wrapper/gradle-wrapper.properties';
if (!fs.readFileSync(wrapper,'utf8').includes('/gradle-8.14.3-bin.zip'))
  throw Error('Update the Gradle checksum for this Expo version');
fs.appendFileSync(wrapper, '\ndistributionSha256Sum=bd71102213493060956ec229d946beee57158dbd89d0e62b91bca0fa2c5f3531\n');
