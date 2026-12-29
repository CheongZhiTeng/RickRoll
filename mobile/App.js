import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Image, Linking,
  Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as NavigationBar from 'expo-navigation-bar';
import { WebView } from 'react-native-webview';
import { HOME, destination, handleBack } from './navigation';

const source = { uri: HOME };
const teal = '#124955';

function openBrowser(url) {
  if (destination(url) !== 'block') {
    Linking.openURL(url).catch(() => Alert.alert('Could not open link', 'Check your browser settings.'));
  }
}

function Browser({ retry }) {
  const view = useRef(null);
  const history = useRef(false);
  const [state, setState] = useState('loading');
  const fail = () => setState('error');

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress',
      () => handleBack(view.current, history.current));
    return () => back.remove();
  }, []);

  useEffect(() => {
    if (state !== 'loading') return;
    const timer = setTimeout(fail, 30000);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <SafeAreaView style={styles.fill}>
      {state !== 'error' && <WebView
        ref={view}
        source={source}
        style={styles.fill}
        applicationNameForUserAgent="FOLDMobile/1"
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={({ url }) => {
          // Handle all schemes here, including ones WebView would pass to Linking.
          const route = destination(url);
          if (route === 'external') openBrowser(url);
          return route === 'internal';
        }}
        onOpenWindow={({ nativeEvent }) => openBrowser(nativeEvent.targetUrl)}
        onNavigationStateChange={nav => { history.current = nav.canGoBack; }}
        onLoadStart={() => setState(current => current === 'error' ? current : 'loading')}
        onLoad={() => setState(current => current === 'error' ? current : 'ready')}
        onError={fail}
        onHttpError={fail}
        onRenderProcessGone={fail}
        mixedContentMode="never"
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        thirdPartyCookiesEnabled={false}
        geolocationEnabled={false}
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        overScrollMode="never"
      />}
      {state !== 'ready' && <View style={styles.overlay}>
        <Image source={require('./assets/splash.png')} style={styles.logo} />
        <Text style={styles.title}>FOLD</Text>
        {state === 'loading' ? <ActivityIndicator accessibilityLabel="Loading FOLD" color="white" /> : <>
          <Text style={styles.message}>Couldn’t load FOLD. Check your connection and try again.</Text>
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={styles.label}>Retry</Text>
          </Pressable>
        </>}
      </View>}
    </SafeAreaView>
  );
}

export default function App() {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const immerse = () => NavigationBar.setVisibilityAsync('hidden').catch(() => {});
    immerse();
    const subscription = AppState.addEventListener('focus', immerse);
    return () => subscription.remove();
  }, []);
  return <SafeAreaProvider style={styles.fill}>
    <StatusBar hidden />
    <Browser key={attempt} retry={() => setAttempt(value => value + 1)} />
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: teal },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: teal,
    justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  logo: { width: 120, height: 120 },
  title: { color: '#fffaf1', fontSize: 34, letterSpacing: 8 },
  message: { color: 'white', textAlign: 'center', maxWidth: 300 },
  retry: { backgroundColor: '#fffaf1', borderRadius: 32, paddingHorizontal: 36, paddingVertical: 15 },
  label: { color: teal, fontWeight: '600' },
});
