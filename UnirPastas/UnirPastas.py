from openpyxl import load_workbook, Workbook
from openpyxl.utils import get_column_letter
from copy import copy
from tkinter import Tk, filedialog

# Criar uma janela Tk root (será escondida)
root = Tk()
root.withdraw()  # Esconde a janela principal

# Abrir diálogo para selecionar arquivo
src_path = filedialog.askopenfilename(
    title="Selecione o arquivo Excel",
    filetypes=[("Arquivos Excel", "*.xlsx"), ("Todos os arquivos", "*.*")]
)

if not src_path:
    print("Nenhum arquivo foi selecionado. O programa será encerrado.")
    exit()

# Carregar workbook com fórmulas (data_only=False)
wb_src = load_workbook(src_path, data_only=False)

def copy_col_widths(ws_src, ws_dst):
    # Copiar larguras conhecendo o maior índice de coluna usado
    max_col = ws_src.max_column
    for c in range(1, max_col + 1):
        col_letter = get_column_letter(c)
        dim = ws_src.column_dimensions.get(col_letter)
        if dim and dim.width:
            ws_dst.column_dimensions[col_letter].width = dim.width

# ========= VERSÃO 1: Fórmulas + Formatação (básica e rápida) =========
wb_formulas = Workbook()
ws_f = wb_formulas.active
ws_f.title = "UNICO_FORMULAS"
row_cursor = 1

for sheet_name in wb_src.sheetnames:
    ws = wb_src[sheet_name]
    ws_f.cell(row=row_cursor, column=1, value=f"=== {sheet_name} ===")
    row_cursor += 1

    copy_col_widths(ws, ws_f)

    max_row = ws.max_row
    max_col = ws.max_column

    for r in range(1, max_row + 1):
        for c in range(1, max_col + 1):
            src_cell = ws.cell(row=r, column=c)
            dst_cell = ws_f.cell(row=row_cursor + r - 1, column=c, value=src_cell.value)

            # number format
            if src_cell.number_format:
                dst_cell.number_format = src_cell.number_format
            # fonte essencial
            if src_cell.font:
                try:
                    dst_cell.font = copy(src_cell.font)
                except Exception:
                    pass
            # alinhamento
            if src_cell.alignment:
                try:
                    dst_cell.alignment = copy(src_cell.alignment)
                except Exception:
                    pass
            # preenchimento sólido
            try:
                if src_cell.fill and getattr(src_cell.fill, "fill_type", None) == "solid":
                    dst_cell.fill = copy(src_cell.fill)
            except Exception:
                pass

    row_cursor += max_row + 2

out_formulas = "/mnt/data/REG.NORTE-ACx1101-RESIZING_UNICO_FORMULAS.xlsx"
wb_formulas.save(out_formulas)

# ========= VERSÃO 2: Valores + Formatação (básica e rápida) =========
wb_src_values = load_workbook(src_path, data_only=True)
wb_values = Workbook()
ws_v = wb_values.active
ws_v.title = "UNICO_VALORES"
row_cursor = 1

for sheet_name in wb_src_values.sheetnames:
    ws_val = wb_src_values[sheet_name]
    ws_style = wb_src[sheet_name]  # para estilos
    ws_v.cell(row=row_cursor, column=1, value=f"=== {sheet_name} ===")
    row_cursor += 1

    copy_col_widths(ws_style, ws_v)

    max_row = ws_val.max_row
    max_col = ws_val.max_column

    for r in range(1, max_row + 1):
        for c in range(1, max_col + 1):
            val = ws_val.cell(row=r, column=c).value
            dst_cell = ws_v.cell(row=row_cursor + r - 1, column=c, value=val)

            src_cell = ws_style.cell(row=r, column=c)
            if src_cell.number_format:
                dst_cell.number_format = src_cell.number_format
            if src_cell.font:
                try:
                    dst_cell.font = copy(src_cell.font)
                except Exception:
                    pass
            if src_cell.alignment:
                try:
                    dst_cell.alignment = copy(src_cell.alignment)
                except Exception:
                    pass
            try:
                if src_cell.fill and getattr(src_cell.fill, "fill_type", None) == "solid":
                    dst_cell.fill = copy(src_cell.fill)
            except Exception:
                pass

    row_cursor += max_row + 2

# Gerar nomes dos arquivos de saída baseados no arquivo de entrada
base_name = src_path.rsplit('.', 1)[0]
out_values = f"{base_name}_UNICO_VALORES.xlsx"
out_formulas = f"{base_name}_UNICO_FORMULAS.xlsx"

wb_values.save(out_values)

print(f"\nArquivos gerados com sucesso:")
print(f"1. {out_formulas}")
print(f"2. {out_values}")
