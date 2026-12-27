import { useState } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface Props {
  title: string;
  description: string;
  onRemove: () => void;
}

export function RemoveButton({ title, description, onRemove }: Props) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button variant="ghost" onPress={() => setAsking(true)}>
        Apagar
      </Button>
      <Dialog
        open={asking}
        title={title}
        description={description}
        onClose={() => setAsking(false)}
      >
        <Button
          onPress={() => {
            setAsking(false);
            onRemove();
          }}
        >
          Apagar
        </Button>
        <Button variant="secondary" onPress={() => setAsking(false)}>
          Voltar
        </Button>
      </Dialog>
    </>
  );
}
