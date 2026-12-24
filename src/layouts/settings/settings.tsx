import { editorFor } from "~/editor.ts";
import { ToggleField } from "~/layouts/settings/toggle-field.tsx";
import { docks, editors, themes, type EditorName } from "~/store/settings.ts";
import { Button } from "~/ui/button.tsx";
import { ButtonGroup } from "~/ui/button-group.tsx";
import { Icon } from "~/ui/icon.tsx";
import { Select } from "~/ui/select.tsx";
import { useBar, useStore } from "~/use-store.ts";

export function Settings() {
  const { store, boot } = useBar();
  const editor = useStore((state) => state.editor);
  const dock = useStore((state) => state.dock);
  const theme = useStore((state) => state.theme);
  const hideEmpty = useStore((state) => state.hideEmpty);
  const fullscreen = useStore((state) => state.fullscreen);
  const autoShow = useStore((state) => state.autoShow);
  const poll = useStore((state) => state.poll);

  return (
    <div class="dbb-settings">
      <label class="dbb-field">
        <span>Editor</span>
        <Select
          aria-label="Editor"
          value={editor ?? ""}
          onChange={(event) =>
            store.setEditor((event.currentTarget.value || null) as EditorName | null)
          }
        >
          <option value="">App default ({editors[editorFor(null, boot.editor)]})</option>
          {Object.entries(editors).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </Select>
      </label>
      <div class="dbb-field">
        <span>Position</span>
        <ButtonGroup
          label="Position"
          name="dock"
          options={docks}
          value={dock}
          onValueChange={(value) => store.setDock(value)}
          labelled
        >
          {(option) => (
            <>
              <Icon name={`dock-${option}`} />
              <span>{option}</span>
            </>
          )}
        </ButtonGroup>
      </div>
      <div class="dbb-field">
        <span>Theme</span>
        <ButtonGroup
          label="Theme"
          name="theme"
          options={themes}
          value={theme}
          onValueChange={(value) => store.setTheme(value)}
          labelled
        >
          {(option) => (
            <>
              <Icon name={option} />
              <span>{option}</span>
            </>
          )}
        </ButtonGroup>
      </div>
      <ToggleField
        label="Hide empty tabs"
        checked={hideEmpty}
        onCheckedChange={(value) => store.setFlag("hideEmpty", value)}
      />
      <ToggleField
        label="Open in full screen"
        checked={fullscreen}
        onCheckedChange={(value) => store.setFlag("fullscreen", value)}
      />
      <ToggleField
        label="Show new requests automatically"
        hint="Switch to each new page, fetch or XHR request as it arrives."
        checked={autoShow}
        onCheckedChange={(value) => store.setFlag("autoShow", value)}
      />
      <ToggleField
        label="Poll for new requests"
        hint="Check the server every 2 seconds for requests from other tabs or tools."
        checked={poll}
        onCheckedChange={(value) => store.setFlag("poll", value)}
      />
      <div class="dbb-settings-footer">
        <span class="dbb-note">Saved in this browser only.</span>
        <Button onClick={() => store.reset()}>Reset to defaults</Button>
      </div>
    </div>
  );
}
