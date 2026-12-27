import { reloadAsync } from 'expo-updates';
import { formatBytes } from '@/shared/lib';
import { Alert, Button, Card, Meter, Text } from '@/shared/ui';
import { useAppUpdate } from '../model/use-app-update';

export function UpdateNotice() {
  const { release, install, startInstall, readyToReload } = useAppUpdate();
  if (release) {
    const downloading = install.step === 'downloading';
    return (
      <Card>
        <Text variant="heading" accessibilityRole="header">
          {`Versão ${release.version} disponível`}
        </Text>
        <Text tone="mutedForeground">
          {`São ${formatBytes(release.size)}. O Android pede a sua confirmação, e os seus dados continuam aqui.`}
        </Text>
        {install.step === 'failed' && (
          <Alert tone="error" title="Não consegui baixar">
            Veja a conexão com o servidor e tente de novo.
          </Alert>
        )}
        {downloading ? (
          <>
            <Meter label="Baixando" percent={install.percent} />
            <Text variant="small" tone="mutedForeground">
              {`Baixando, ${install.percent}%`}
            </Text>
          </>
        ) : (
          <Button onPress={() => void startInstall(release)}>
            {install.step === 'failed' ? 'Tentar de novo' : 'Baixar e instalar'}
          </Button>
        )}
      </Card>
    );
  }
  return readyToReload ? (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        Tem novidade no app
      </Text>
      <Text tone="mutedForeground">
        Já está baixada. Entra sozinha quando o app abrir de novo.
      </Text>
      <Button variant="secondary" onPress={() => void reloadAsync()}>
        Usar agora
      </Button>
    </Card>
  ) : null;
}
