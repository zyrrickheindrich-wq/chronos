import { User } from '../types';
import { usersService } from '../services/usersService';

export class UtilisateurManager {
  creerUtilisateur(input: Omit<User, 'id' | 'createdAt'>): User {
    return usersService.create(input);
  }

  modifierUtilisateur(userId: string, patch: Partial<Omit<User, 'id' | 'createdAt'>>): User {
    return usersService.update(userId, patch);
  }

  archiverUtilisateur(userId: string, archivedBy: string): User {
    return usersService.archive(userId, archivedBy);
  }

  supprimerUtilisateur(userId: string): void {
    usersService.remove(userId);
  }

  listerUtilisateurs(): User[] {
    return usersService.listAll();
  }
}
