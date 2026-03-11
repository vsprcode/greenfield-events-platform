import type { UserRole } from "../model/user-role";

export interface SeedAccessProfile {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  organizationLabel: string;
  description: string;
}

export const seedAccessProfiles: SeedAccessProfile[] = [
  {
    id: "account_platform_admin",
    name: "Camila Rocha",
    email: "admin@greenfield.local",
    password: "demo123",
    role: "admin",
    organizationLabel: "Greenfield + Aurora",
    description: "Admin da plataforma com troca de organização e visão global.",
  },
  {
    id: "account_greenfield_coordinator",
    name: "Lucas Freitas",
    email: "coordinator@greenfield.local",
    password: "demo123",
    role: "coordinator",
    organizationLabel: "Greenfield Eventos",
    description: "Coordena calendário, escala, confirmação e operação da igreja base.",
  },
  {
    id: "account_greenfield_member",
    name: "Ana Beatriz",
    email: "member@greenfield.local",
    password: "demo123",
    role: "member",
    organizationLabel: "Greenfield Eventos",
    description: "Pessoa escalável com leitura pessoal de agenda e confirmação.",
  },
  {
    id: "account_aurora_coordinator",
    name: "Daniela Prado",
    email: "coordinator@aurora.local",
    password: "demo123",
    role: "coordinator",
    organizationLabel: "Aurora Teams",
    description: "Coordenação local da segunda organização white label.",
  },
  {
    id: "account_aurora_member",
    name: "Marcos Vidal",
    email: "member@aurora.local",
    password: "demo123",
    role: "member",
    organizationLabel: "Aurora Teams",
    description: "Pessoa da operação Aurora para validar experiência multi-tenant.",
  },
];
