module.exports = ({ config }) => {
  const lifeHubUrl = process.env.EXPO_PUBLIC_LIFEHUB_URL;
  const issuer = process.env.EXPO_PUBLIC_GATEHOUSE_ISSUER;
  return {
    ...config,
    updates: {
      ...config.updates,
      ...(lifeHubUrl && { url: `${lifeHubUrl}/app/update` }),
    },
    extra: { ...config.extra, lifeHubUrl, issuer },
  };
};
