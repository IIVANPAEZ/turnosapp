"use client";

import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Descarga los turnos del período que se está viendo, en Excel o PDF. */
export function DownloadMenu({ excelHref, pdfHref }: { excelHref: string; pdfHref: string }) {
  const options = [
    { href: excelHref, icon: FileSpreadsheet, name: "Excel", hint: "Para ordenar, filtrar y sumar" },
    { href: pdfHref, icon: FileText, name: "PDF", hint: "Para imprimir o mandar" },
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="lg" className="border-border px-3 font-normal" />}>
        <Download /> Descargar
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {options.map(({ href, icon: Icon, name, hint }) => (
          // <a> y no <Link>: es un archivo, no una pantalla (y no se precarga).
          <DropdownMenuItem key={name} render={<a href={href} />} className="gap-2.5 px-2 py-2">
            <Icon className="text-muted-foreground" />
            <span className="flex flex-col">
              <span className="font-medium">{name}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
