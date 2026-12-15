import { useState } from 'react';
import { useNavigate } from 'react-router';

import { EntityDetails } from '@/components/entities/entity-details';
import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';

import type { Material } from '../types/material';

import { DeleteMaterialDialog } from './delete-material-dialog';
import { materialDefinition } from './material-definition';

export function MaterialDetails() {
  const { roles } = useAuth();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<Material | null>(null);
  return (
    <>
      <EntityDetails
        entity={materialDefinition}
        action={(material) =>
          roles.includes('Admin') && (
            <button
              type="button"
              className={actions.secondary}
              onClick={() => setDeleting(material)}
            >
              Delete material
            </button>
          )
        }
      />
      {deleting && (
        <DeleteMaterialDialog
          material={deleting}
          close={() => setDeleting(null)}
          onDeleted={() => void navigate('/materials')}
        />
      )}
    </>
  );
}
