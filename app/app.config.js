module.exports = ({ config }) => {
  const lifeHubUrl = process.env.EXPO_PUBLIC_LIFEHUB_URL;
  const issuer = process.env.EXPO_PUBLIC_GATEHOUSE_ISSUER;
  const assistantUrl = process.env.EXPO_PUBLIC_ASSISTANT_URL;
  return {
    ...config,
    updates: {
      ...config.updates,
      ...(lifeHubUrl && { url: `${lifeHubUrl}/app/update` }),
    },
    extra: {
      ...config.extra,
      lifeHubUrl,
      issuer,
      ...(assistantUrl && { assistantUrl }),
    },
  };
};
