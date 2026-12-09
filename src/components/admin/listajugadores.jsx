
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Paper,
  Button,
  Checkbox,
  FormControlLabel,
  TableSortLabel,
} from "@mui/material";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import servicio from "../../services/servicio";

export default function JugadoresAdmin() {
  const [jugadores, setJugadores] = useState([]);
  const [procesando, setProcesando] = useState({});

  // Ordenamiento por edición
  const [orden, setOrden] = useState("asc");

  const traerJugadores = async () => {
    try {
      const response = await servicio.traerJugadores();
      setJugadores(response);
    } catch (error) {
      console.error("Error al traer jugadores:", error);
    }
  };

  useEffect(() => {
    traerJugadores();
  }, []);

  // Ordenar por edición
  const ordenarPorEdicion = () => {
    setOrden((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const jugadoresOrdenados = [...jugadores].sort((a, b) => {
    const edicionA = a.edicion || "";
    const edicionB = b.edicion || "";

    return orden === "asc"
      ? String(edicionA).localeCompare(String(edicionB), "es", {
          numeric: true,
        })
      : String(edicionB).localeCompare(String(edicionA), "es", {
          numeric: true,
        });
  });

  // Formatear fecha sin modificar la hora argentina guardada en DATETIME
  const formatearFecha = (fecha) => {
    if (!fecha) return "-";

    const valor = String(fecha).replace("T", " ");
    const [fechaParte, horaParte] = valor.split(" ");

    if (!fechaParte) return "-";

    const [anio, mes, dia] = fechaParte.split("-");

    if (!anio || !mes || !dia) return "-";

    return `${dia}/${mes}/${anio} ${horaParte ? horaParte.substring(0, 8) : ""}`;
  };

  // Agregar o quitar jugador del grupo de WhatsApp
  const cambiarEstadoWhatsApp = async (jugador, seleccionado) => {
    const id = jugador.id;

    if (procesando[id]) return;

    const estadoAnterior = jugador.agregado;
    const fechaAnterior = jugador.fecha_agregado;

    setProcesando((prev) => ({
      ...prev,
      [id]: true,
    }));

    // Actualización visual
    setJugadores((prev) =>
      prev.map((j) =>
        j.id === id
          ? {
              ...j,
              agregado: seleccionado ? "Si" : "No",
            }
          : j
      )
    );

    try {
      await servicio.actualizarAgregadoWhatsApp({
        id: id,
        agregado: seleccionado ? "Si" : "No",
      });

      // Volver a consultar para obtener la fecha real guardada
      await traerJugadores();

      console.log(
        seleccionado
          ? "Jugador agregado a WhatsApp"
          : "Jugador quitado de WhatsApp"
      );

    } catch (error) {
      console.error("Error actualizando WhatsApp:", error);

      setJugadores((prev) =>
        prev.map((j) =>
          j.id === id
            ? {
                ...j,
                agregado: estadoAnterior,
                fecha_agregado: fechaAnterior,
              }
            : j
        )
      );

      alert(
        error.response?.data?.mensaje ||
        "No se pudo actualizar el jugador en WhatsApp"
      );
    } finally {
      setProcesando((prev) => ({
        ...prev,
        [id]: false,
      }));
    }
  };

  const descargarExcel = () => {
    const datos = jugadoresOrdenados.map((j) => ({
      "Nombre y Apellido": `${j.nombre} ${j.apellido}`,
      DNI: j.dni || "",
      Edicion: j.edicion || "",
      Telefono: j.telefono || "",
      Direccion: j.direccion || "",
      Equipo: j.equipo || "",
      Capitan: Number(j.capitan) === 1 ? "Sí" : "No",
      "Agregado a WhatsApp": j.agregado || "No",
      "Fecha agregado": formatearFecha(j.fecha_agregado),
    }));

    const ws = XLSX.utils.json_to_sheet(datos);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, "Jugadores");

    const excelBuffer = XLSX.write(wb, {
      bookType: "xlsx",
      type: "array",
    });

    const fileData = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(fileData, "jugadores.xlsx");
  };
// Normalizar teléfono argentino para WhatsApp
const obtenerTelefonoWhatsApp = (telefono) => {
  if (!telefono) return null;

  // Quitar espacios, guiones, paréntesis y cualquier carácter no numérico
  let numero = String(telefono).replace(/\D/g, "");

  // Si empieza con 0, quitarlo
  if (numero.startsWith("0")) {
    numero = numero.substring(1);
  }

  // Si tiene característica argentina 54, dejarlo como está
  if (numero.startsWith("54")) {
    return numero;
  }

  // Si no tiene código de país, agregar 54
  return `54${numero}`;
};  



  return (
    <Box p={3}>
      <Box
        mb={2}
        display="flex"
        justifyContent="space-between"
        alignItems="center"
      >
        <Typography variant="h4">
          Lista de Jugadores
        </Typography>

        <Button
          variant="contained"
          color="success"
          onClick={descargarExcel}
        >
          Descargar Excel
        </Button>
      </Box>

      <Table component={Paper}>
        <TableHead>
          <TableRow>
            <TableCell>
              <b>Nombre y Apellido</b>
            </TableCell>

            <TableCell>
              <b>DNI</b>
            </TableCell>

            <TableCell>
              <TableSortLabel
                active
                direction={orden}
                onClick={ordenarPorEdicion}
              >
                <b>Edición</b>
              </TableSortLabel>
            </TableCell>

            <TableCell>
              <b>Teléfono</b>
            </TableCell>
<TableCell>
  <b>WhatsApp</b>
</TableCell>
            <TableCell>
              <b>Dirección</b>
            </TableCell>

            <TableCell>
              <b>Equipo</b>
            </TableCell>

            <TableCell>
              <b>Capitán</b>
            </TableCell>

            <TableCell>
              <b>Agregado a WhatsApp</b>
            </TableCell>

            <TableCell>
              <b>Fecha agregado</b>
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {jugadoresOrdenados.length > 0 ? (
            jugadoresOrdenados.map((jugador) => (
              <TableRow key={jugador.id}>
                <TableCell>
                  {jugador.nombre} {jugador.apellido}
                </TableCell>

                <TableCell>
                  {jugador.dni || "-"}
                </TableCell>

                <TableCell>
                  {jugador.edicion || "-"}
                </TableCell>

                <TableCell>
                  {jugador.telefono || "-"}
                </TableCell>
<TableCell>
  {obtenerTelefonoWhatsApp(jugador.telefono) ? (
    <Button
      variant="contained"
      color="success"
      size="small"
      component="a"
      href={`https://wa.me/${obtenerTelefonoWhatsApp(jugador.telefono)}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      Enviar WhatsApp
    </Button>
  ) : (
    "-"
  )}
</TableCell>
                <TableCell>
                  {jugador.direccion || "-"}
                </TableCell>

                <TableCell>
                  {jugador.equipo || "-"}
                </TableCell>

                <TableCell>
                  {Number(jugador.capitan) === 1 ? "✅" : "-"}
                </TableCell>

                <TableCell>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={jugador.agregado === "Si"}
                        disabled={!!procesando[jugador.id]}
                        onChange={(e) =>
                          cambiarEstadoWhatsApp(
                            jugador,
                            e.target.checked
                          )
                        }
                      />
                    }
                    label={
                      procesando[jugador.id]
                        ? "Procesando..."
                        : jugador.agregado === "Si"
                        ? "Agregado"
                        : "No agregado"
                    }
                  />
                </TableCell>

                <TableCell>
                  {formatearFecha(jugador.fecha_agregado)}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={9} align="center">
                No hay jugadores cargados
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Box>
  );
}
