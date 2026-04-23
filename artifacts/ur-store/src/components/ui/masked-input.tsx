import React from "react";
import { Input } from "./input";
import { maskCPF_CNPJ, maskPhone } from "@/lib/formatters";

export interface MaskedInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  maskType?: "cpf_cnpj" | "phone" | "none";
  value?: string;
  onChange: (value: string) => void;
}

export const MaskedInput = React.forwardRef<HTMLInputElement, MaskedInputProps>(
  ({ className, maskType = "none", value, onChange, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let rawValue = e.target.value;
      
      if (maskType === "cpf_cnpj") {
        rawValue = maskCPF_CNPJ(rawValue);
      } else if (maskType === "phone") {
        rawValue = maskPhone(rawValue);
      }
      
      onChange(rawValue);
    };

    return (
      <Input
        {...props}
        ref={ref}
        value={value ?? ""}
        onChange={handleChange}
        className={className}
      />
    );
  }
);

MaskedInput.displayName = "MaskedInput";
