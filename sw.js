const CACHE_NAME = 'pilicheck-shell-v2';
const APP_SHELL = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './manifest.webmanifest',
    './icons/pilicheck.svg'
];
const OFFLINE_MODEL_ASSETS = [
    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@latest/dist/tf.min.js',
    'https://cdn.jsdelivr.net/npm/@teachablemachine/image@latest/dist/teachablemachine-image.min.js',
    'https://teachablemachine.withgoogle.com/models/RVF7Q5aIZ/model.json',
    'https://teachablemachine.withgoogle.com/models/RVF7Q5aIZ/metadata.json',
    'https://teachablemachine.withgoogle.com/models/RVF7Q5aIZ/model.weights.bin'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(async cache => {
                await cache.addAll(APP_SHELL);
                await Promise.all(OFFLINE_MODEL_ASSETS.map(async asset => {
                    try {
                        await cache.add(asset);
                    } catch (error) {
                        console.warn('Unable to cache online model asset:', asset, error);
                    }
                }));
            })
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') {
        return;
    }

    const requestUrl = new URL(event.request.url);
    const isLocalRequest = requestUrl.origin === self.location.origin;
    const isModelRequest = OFFLINE_MODEL_ASSETS.includes(event.request.url);
    if (!isLocalRequest && !isModelRequest) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then(response => {
                const responseCopy = response.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseCopy));
                return response;
            })
            .catch(() => caches.match(event.request).then(response => response || caches.match('./index.html')))
    );
});
