export interface CurrentUser {
  id: number;
  nomUtilisateur: string;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  photo?: string;
  entiteId?: number;
  employeId?: number;
  mfaActive: boolean;
  superAdmin: boolean;
  toutesEntites: boolean;
  entitesAutorisees: number[];
  roles: string[];
  permissions: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  changementMotDePasseRequis: boolean;
  utilisateur: CurrentUser;
}
