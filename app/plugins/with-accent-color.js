const {
  AndroidConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
} = require('expo/config-plugins');

const NAME = 'colorAccent';

function setColor(config, value) {
  config.modResults = AndroidConfig.Colors.assignColorValue(config.modResults, {
    name: NAME,
    value,
  });
  return config;
}

module.exports = function withAccentColor(config, { light, dark }) {
  config = withAndroidColors(config, (colors) => setColor(colors, light));
  config = withAndroidColorsNight(config, (colors) => setColor(colors, dark));
  return withAndroidStyles(config, (styles) => {
    styles.modResults = AndroidConfig.Styles.assignStylesValue(
      styles.modResults,
      {
        add: true,
        parent: AndroidConfig.Styles.getAppThemeGroup(),
        name: NAME,
        value: `@color/${NAME}`,
      },
    );
    return styles;
  });
};
