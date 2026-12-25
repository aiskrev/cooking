const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('pack'); // вграденият каталог: чете се като файл, не влиза в кода
module.exports = config;
