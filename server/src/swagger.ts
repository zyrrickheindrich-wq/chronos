/**
 * @file swagger.ts
 * @description Configuration Swagger/OpenAPI pour la documentation automatique de l'API
 * 
 * Cette configuration génère une documentation interactive accessible via /api-docs
 * Elle documente tous les endpoints REST avec leurs paramètres, réponses et exemples.
 */

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Gestion d\'Horaires - Collège La Cité',
      version: '1.0.0',
      description: `
        API REST pour le système de gestion d'horaires académiques.
        
        ## Fonctionnalités principales
        
        - **Authentification JWT** : Sécurisation des endpoints
        - **RBAC** : Contrôle d'accès par rôles (Admin, RA)
        - **Détection de conflits** : Validation automatique des planifications
        - **Soft delete** : Archivage au lieu de suppression
        
        ## Authentification
        
        La plupart des endpoints nécessitent un token JWT dans le header Authorization :
        \`\`\`
        Authorization: Bearer <votre_token_jwt>
        \`\`\`
        
        Obtenez un token via POST /api/auth/login
      `,
      contact: {
        name: 'Équipe de développement',
        email: 'support@lacite.ca'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Serveur de développement'
      },
      {
        url: 'https://api.gestion-horaires.lacite.ca',
        description: 'Serveur de production'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT obtenu via /api/auth/login'
        }
      },
      schemas: {
        User: {
          type: 'object',
          required: ['email', 'password', 'role'],
          properties: {
            id: {
              type: 'integer',
              description: 'ID unique de l\'utilisateur',
              example: 1
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Email de l\'utilisateur',
              example: 'admin@lacite.ca'
            },
            role: {
              type: 'string',
              enum: ['ADMIN', 'RA'],
              description: 'Rôle de l\'utilisateur',
              example: 'ADMIN'
            },
            is_archived: {
              type: 'boolean',
              description: 'Statut d\'archivage',
              example: false
            },
            created_at: {
              type: 'string',
              format: 'date-time',
              description: 'Date de création'
            }
          }
        },
        Course: {
          type: 'object',
          required: ['name', 'code', 'duration', 'required_room_type'],
          properties: {
            id: {
              type: 'integer',
              example: 1
            },
            name: {
              type: 'string',
              description: 'Nom du cours',
              example: 'Mathématiques avancées'
            },
            code: {
              type: 'string',
              description: 'Code unique du cours',
              example: 'MATH301'
            },
            duration: {
              type: 'integer',
              description: 'Durée en heures',
              example: 3
            },
            required_room_type: {
              type: 'string',
              enum: ['CLASSE', 'LABO'],
              description: 'Type de salle requis',
              example: 'CLASSE'
            },
            program: {
              type: 'string',
              description: 'Programme académique',
              example: 'Informatique'
            },
            is_archived: {
              type: 'boolean',
              example: false
            }
          }
        },
        Room: {
          type: 'object',
          required: ['name', 'type', 'capacity'],
          properties: {
            id: {
              type: 'integer',
              example: 1
            },
            name: {
              type: 'string',
              description: 'Nom de la salle',
              example: 'A101'
            },
            type: {
              type: 'string',
              enum: ['CLASSE', 'LABO'],
              description: 'Type de salle',
              example: 'CLASSE'
            },
            capacity: {
              type: 'integer',
              description: 'Capacité maximale',
              example: 30
            },
            is_archived: {
              type: 'boolean',
              example: false
            }
          }
        },
        Professor: {
          type: 'object',
          required: ['first_name', 'last_name', 'specialty'],
          properties: {
            id: {
              type: 'integer',
              example: 1
            },
            first_name: {
              type: 'string',
              description: 'Prénom',
              example: 'Jean'
            },
            last_name: {
              type: 'string',
              description: 'Nom',
              example: 'Dupont'
            },
            specialty: {
              type: 'string',
              description: 'Spécialité',
              example: 'Mathématiques'
            },
            is_archived: {
              type: 'boolean',
              example: false
            }
          }
        },
        Planning: {
          type: 'object',
          required: ['course_id', 'room_id', 'day_date', 'start_time', 'end_time'],
          properties: {
            id: {
              type: 'integer',
              example: 1
            },
            course_id: {
              type: 'integer',
              description: 'ID du cours',
              example: 1
            },
            room_id: {
              type: 'integer',
              description: 'ID de la salle',
              example: 1
            },
            day_date: {
              type: 'string',
              format: 'date',
              description: 'Date de la planification',
              example: '2026-03-24'
            },
            start_time: {
              type: 'string',
              pattern: '^\\d{2}:\\d{2}$',
              description: 'Heure de début (HH:MM)',
              example: '09:00'
            },
            end_time: {
              type: 'string',
              pattern: '^\\d{2}:\\d{2}$',
              description: 'Heure de fin (HH:MM)',
              example: '12:00'
            },
            status: {
              type: 'string',
              enum: ['PLANNED', 'CANCELLED', 'TO_FIX'],
              description: 'Statut de la planification',
              example: 'PLANNED'
            },
            created_by: {
              type: 'integer',
              description: 'ID de l\'utilisateur créateur',
              example: 1
            }
          }
        },
        Assignment: {
          type: 'object',
          required: ['planning_id', 'professor_id'],
          properties: {
            id: {
              type: 'integer',
              example: 1
            },
            planning_id: {
              type: 'integer',
              description: 'ID de la planification',
              example: 1
            },
            professor_id: {
              type: 'integer',
              description: 'ID du professeur',
              example: 1
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Message d\'erreur',
              example: 'Ressource non trouvée'
            },
            details: {
              type: 'string',
              description: 'Détails supplémentaires',
              example: 'Le cours avec l\'ID 999 n\'existe pas'
            }
          }
        },
        ValidationError: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              example: 'Erreur de validation'
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  path: {
                    type: 'array',
                    items: { type: 'string' }
                  },
                  message: {
                    type: 'string'
                  }
                }
              }
            }
          }
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Token JWT manquant ou invalide',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              },
              example: {
                error: 'Token manquant ou invalide'
              }
            }
          }
        },
        ForbiddenError: {
          description: 'Accès interdit - Permissions insuffisantes',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              },
              example: {
                error: 'Accès interdit'
              }
            }
          }
        },
        NotFoundError: {
          description: 'Ressource non trouvée',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        ValidationError: {
          description: 'Erreur de validation des données',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ValidationError'
              }
            }
          }
        },
        ConflictError: {
          description: 'Conflit détecté (salle ou professeur déjà occupé)',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              },
              example: {
                error: 'Conflit horaire détecté',
                details: 'La salle A101 est déjà occupée de 09:00 à 12:00'
              }
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'Endpoints d\'authentification et gestion de session'
      },
      {
        name: 'Users',
        description: 'Gestion des utilisateurs (Admin uniquement)'
      },
      {
        name: 'Courses',
        description: 'Gestion des cours académiques'
      },
      {
        name: 'Rooms',
        description: 'Gestion des salles de classe et laboratoires'
      },
      {
        name: 'Professors',
        description: 'Gestion des professeurs'
      },
      {
        name: 'Plannings',
        description: 'Gestion des planifications de cours'
      },
      {
        name: 'Assignments',
        description: 'Affectation des professeurs aux cours'
      },
      {
        name: 'Health',
        description: 'Vérification de l\'état du système'
      }
    ]
  },
  apis: ['./src/routes/*.ts', './dist/routes/*.js']
};

const swaggerSpec = swaggerJsdoc(options);

/**
 * Configure Swagger UI pour l'application Express
 * 
 * @param app Instance Express
 */
export function setupSwagger(app: Express): void {
  // Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'API Gestion d\'Horaires - Documentation'
  }));

  // JSON spec endpoint
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  console.log('  Database URL:', process.env.DATABASE_URL);
  console.log('  Environment:', process.env.NODE_ENV);
  console.log('  Port:', process.env.PORT);
  console.log('  CORS Origin:', process.env.CORS_ORIGIN);
  console.log('  JWT Expires In:', process.env.JWT_EXPIRES_IN);
  console.log('  JWT Secret length:', process.env.JWT_SECRET?.length || 0);
  console.log('  Swagger documentation disponible sur http://localhost:3000/api-docs');
}

export default swaggerSpec;
