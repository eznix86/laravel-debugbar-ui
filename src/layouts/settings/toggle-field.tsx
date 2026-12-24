type Props = {
  label: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export function ToggleField({ label, hint, checked, onCheckedChange }: Props) {
  return (
    <label class="dbb-field">
      <span>
        {label}
        {hint && <span class="dbb-hint">{hint}</span>}
      </span>
      <input
        type="checkbox"
        class="dbb-check"
        checked={checked}
        onChange={(event) => onCheckedChange(event.currentTarget.checked)}
      />
    </label>
  );
}
