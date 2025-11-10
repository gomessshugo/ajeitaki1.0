// Utilitários para máscara de CEP

/**
 * Aplica máscara de CEP (00000-000) enquanto o usuário digita
 */
export function applyCEPMask(value: string): string {
  // Remove tudo que não é número
  const numbers = value.replace(/\D/g, '');

  // Limita a 8 dígitos
  const limited = numbers.slice(0, 8);

  // Aplica a máscara
  if (limited.length <= 5) {
    return limited;
  } else {
    return `${limited.slice(0, 5)}-${limited.slice(5)}`;
  }
}

/**
 * Valida se o CEP está completo
 */
export function isCEPComplete(cep: string): boolean {
  const numbers = cep.replace(/\D/g, '');
  return numbers.length === 8;
}

/**
 * Hook para usar máscara de CEP em inputs
 */
export function useCEPMask() {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = applyCEPMask(e.target.value);
    e.target.value = masked;
  };

  return { handleChange, applyCEPMask, isCEPComplete };
}

