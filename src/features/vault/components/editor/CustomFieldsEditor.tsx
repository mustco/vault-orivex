"use client";

import React from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";

import { generateUuid } from "@/shared/identity/identifiers";
import { Button } from "@/shared/ui/button/Button";
import { IconButton } from "@/shared/ui/button/IconButton";
import { Checkbox } from "@/shared/ui/toggle/Checkbox";
import { TextInput } from "@/shared/ui/input/TextInput";
import { PasswordInput } from "@/shared/ui/input/PasswordInput";
import { DropdownItem, DropdownLabel, DropdownMenu } from "@/shared/ui/dropdown/DropdownMenu";
import { FieldType, type ItemCustomField } from "@/features/vault/model/item";

const selectableTypes = [FieldType.Text, FieldType.Hidden, FieldType.Boolean];

export interface CustomFieldsEditorProps {
  fields: ItemCustomField[];
  onChange: (fields: ItemCustomField[]) => void;
}

import { useTranslation } from "@/shared/i18n";

export const CustomFieldsEditor: React.FC<CustomFieldsEditorProps> = ({ fields, onChange }) => {
  const { t, isIndonesian } = useTranslation();

  const typeLabels: Record<number, string> = {
    [FieldType.Text]: t.item.text,
    [FieldType.Hidden]: t.item.hidden,
    [FieldType.Boolean]: t.item.checkbox,
  };

  const add = (type: FieldType) =>
    onChange([...fields, { id: generateUuid(), name: "", value: "", type }]);

  const update = (index: number, patch: Partial<ItemCustomField>) =>
    onChange(fields.map((field, position) => (position === index ? { ...field, ...patch } : field)));

  const remove = (index: number) => onChange(fields.filter((_, position) => position !== index));

  return (
    <div className="flex flex-col gap-3">
      {fields.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {fields.map((field, index) => (
            <li key={field.id ?? index} className="flex items-end gap-2">
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <TextInput
                  value={field.name}
                  onChange={(event) => update(index, { name: event.target.value })}
                  placeholder={isIndonesian ? `Nama bidang ${index + 1}` : `Field ${index + 1} name`}
                  aria-label={`Custom field ${index + 1} name`}
                />
                {field.type === FieldType.Boolean ? (
                  <label className="flex h-10 items-center gap-2.5 rounded-md border border-input bg-elevated px-3 text-[0.8125rem]">
                    <Checkbox
                      checked={field.value === "true"}
                      onChange={(checked) => update(index, { value: checked ? "true" : "false" })}
                      aria-label={field.name || `Custom field ${index + 1} value`}
                    />
                    <span className="text-muted-foreground">
                      {field.value === "true" ? (isIndonesian ? "Dicentang" : "Checked") : (isIndonesian ? "Tidak dicentang" : "Unchecked")}
                    </span>
                  </label>
                ) : field.type === FieldType.Hidden ? (
                  <PasswordInput
                    copyLabel={field.name || (isIndonesian ? "Nilai" : "Value")}
                    value={field.value}
                    onChange={(event) => update(index, { value: event.target.value })}
                    aria-label={`Custom field ${index + 1} value`}
                  />
                ) : (
                  <TextInput
                    value={field.value}
                    onChange={(event) => update(index, { value: event.target.value })}
                    placeholder={t.item.fieldValue}
                    aria-label={`Custom field ${index + 1} value`}
                  />
                )}
              </div>

              <DropdownMenu
                align="right"
                trigger={
                  <Button
                    variant="outline"
                    size="none"
                    className="h-10 shrink-0 gap-1.5 px-2.5 text-[0.75rem] text-muted-foreground"
                  >
                    {typeLabels[field.type] ?? "Text"}
                    <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
                  </Button>
                }
              >
                <DropdownLabel>{t.item.fieldType}</DropdownLabel>
                {selectableTypes.map((type) => (
                  <DropdownItem
                    key={type}
                    hint={field.type === type ? (isIndonesian ? "Aktif" : "Current") : undefined}
                    onClick={() =>
                      update(index, {
                        type,
                        value:
                          type === FieldType.Boolean
                            ? field.value === "true"
                              ? "true"
                              : "false"
                            : field.value,
                      })
                    }
                  >
                    {typeLabels[type]}
                  </DropdownItem>
                ))}
              </DropdownMenu>

              <IconButton
                variant="outline"
                label={isIndonesian ? `Hapus ${field.name || `bidang ${index + 1}`}` : `Remove ${field.name || `field ${index + 1}`}`}
                onClick={() => remove(index)}
                className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive"
              >
                <Trash2 />
              </IconButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-[0.8125rem] leading-5 text-muted-foreground">
          {t.item.customFieldsHint}
        </p>
      )}

      <DropdownMenu
        align="left"
        side="top"
        trigger={
          <Button variant="outline" size="sm" startIcon={<Plus aria-hidden="true" />}>
            {t.item.addCustomField}
          </Button>
        }
      >
        <DropdownLabel>{t.item.fieldType}</DropdownLabel>
        {selectableTypes.map((type) => (
          <DropdownItem key={type} onClick={() => add(type)}>
            {typeLabels[type]}
          </DropdownItem>
        ))}
      </DropdownMenu>
    </div>
  );
};
