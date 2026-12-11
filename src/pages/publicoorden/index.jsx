import React from "react";

import Formulario from "../../components/form";
import Lleno from "../../components/admin/orden";
import { useNavigate } from "react-router-dom";
import { Button } from '@mui/material';
const HeroSection = () => {
    const navigate = useNavigate();
  return (
   <>
  
   <Lleno/> 
   </>
  );
};

export default HeroSection;