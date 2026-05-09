document.addEventListener('DOMContentLoaded', () => {
  const tableBody = document.getElementById('modsTableBody');
  const deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
  let modAEliminar = null;
  let modEnEdicion = null;

  const btnGlobalBorrar = document.getElementById('btn-global-borrar');
  const btnGlobalEditar = document.getElementById('btn-global-editar');
  const btnGlobalGuarda = document.getElementById('btn-global-guarda');
  const btnGlobalGuardaRight = document.getElementById('btn-global-guarda-right');
  const btnGlobalCancelar = document.getElementById('btn-global-cancelar');

  // Seleccionar checkbox
  tableBody?.addEventListener('change', (e) => {
    if (e.target.classList.contains('row-checkbox')) {
      // Solo permitir un checkbox seleccionado (si se marca uno, desmarcar los demás)
      if (e.target.checked) {
        document.querySelectorAll('.row-checkbox').forEach(cb => {
          if (cb !== e.target) cb.checked = false;
        });
      }

      const checkedBoxes = document.querySelectorAll('.row-checkbox:checked');
      if (checkedBoxes.length === 1 && !modEnEdicion) {
        btnGlobalBorrar.disabled = false;
        btnGlobalEditar.disabled = false;
      } else {
        btnGlobalBorrar.disabled = true;
        btnGlobalEditar.disabled = true;
      }
    }
  });

  // Editar
  btnGlobalEditar?.addEventListener('click', () => {
    const checked = document.querySelector('.row-checkbox:checked');
    if (!checked) return;

    const id = checked.dataset.id;
    modEnEdicion = id;
    const row = document.getElementById(`row-${id}`);

    row.querySelector('.nombre-text').classList.add('d-none');
    row.querySelector('.autor-text').classList.add('d-none');
    row.querySelector('.categoria-text').classList.add('d-none');
    row.querySelector('.url-text').classList.add('d-none');
    
    row.querySelector('.nombre-edit').classList.remove('d-none');
    row.querySelector('.autor-edit').classList.remove('d-none');
    row.querySelector('.categoria-edit').classList.remove('d-none');
    row.querySelector('.url-edit').classList.remove('d-none');
    
    btnGlobalBorrar.classList.add('d-none');
    btnGlobalEditar.classList.add('d-none');
    btnGlobalGuarda.classList.remove('d-none');
    btnGlobalGuardaRight.classList.remove('d-none');
    btnGlobalCancelar.classList.remove('d-none');
    
    row.querySelector('.nombre-edit').focus();
    
    // Disable other checkboxes
    document.querySelectorAll('.row-checkbox').forEach(cb => cb.disabled = true);
  });

  // Cancelar Edición
  btnGlobalCancelar?.addEventListener('click', () => {
    if (!modEnEdicion) return;
    const row = document.getElementById(`row-${modEnEdicion}`);
    
    row.querySelector('.nombre-text').classList.remove('d-none');
    row.querySelector('.autor-text').classList.remove('d-none');
    row.querySelector('.categoria-text').classList.remove('d-none');
    row.querySelector('.url-text').classList.remove('d-none');
    
    row.querySelector('.nombre-edit').classList.add('d-none');
    row.querySelector('.autor-edit').classList.add('d-none');
    row.querySelector('.categoria-edit').classList.add('d-none');
    row.querySelector('.url-edit').classList.add('d-none');
    
    btnGlobalBorrar.classList.remove('d-none');
    btnGlobalEditar.classList.remove('d-none');
    btnGlobalGuarda.classList.add('d-none');
    btnGlobalGuardaRight.classList.add('d-none');
    btnGlobalCancelar.classList.add('d-none');
    
    modEnEdicion = null;
    document.querySelectorAll('.row-checkbox').forEach(cb => cb.disabled = false);
  });

  // Guardar Edición
  const guardarEdicion = async () => {
    if (!modEnEdicion) return;
    const row = document.getElementById(`row-${modEnEdicion}`);
    
    const nombre = row.querySelector('.nombre-edit').value.trim();
    const autor = row.querySelector('.autor-edit').value.trim();
    const categoria = row.querySelector('.categoria-edit').value;
    const url = row.querySelector('.url-edit').value.trim();
    
    if (!nombre || nombre.length > 100 || !autor || autor.length > 100) {
      alert('❌ Nombre y autor son obligatorios y no pueden exceder 100 caracteres');
      return;
    }
    
    try {
      btnGlobalGuarda.disabled = true;
      btnGlobalGuardaRight.disabled = true;
      btnGlobalGuarda.innerHTML = 'Guardando...';
      btnGlobalGuardaRight.innerHTML = 'Guardando...';
      
      const response = await fetch(`/api/mods/${modEnEdicion}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, autor, categoria, url })
      });
      
      const result = await response.json();
      
      if (result.success) {
        row.querySelector('.nombre-text').textContent = nombre;
        row.querySelector('.autor-text').textContent = autor;
        row.querySelector('.categoria-text').textContent = categoria;
        row.querySelector('.url-text').textContent = url ? 'Ver Link' : '';
        
        btnGlobalCancelar.click(); // Reuse cancel logic to reset view
        row.classList.add('table-success');
        setTimeout(() => row.classList.remove('table-success'), 2000);
      } else {
        alert(`❌ Error: ${result.message}`);
      }
    } catch (error) {
      alert('❌ Error de conexión al guardar cambios');
    } finally {
      btnGlobalGuarda.disabled = false;
      btnGlobalGuardaRight.disabled = false;
      btnGlobalGuarda.innerHTML = 'Guarda';
      btnGlobalGuardaRight.innerHTML = 'Guarda';
    }
  };

  btnGlobalGuarda?.addEventListener('click', guardarEdicion);
  btnGlobalGuardaRight?.addEventListener('click', guardarEdicion);

  // Borrar
  btnGlobalBorrar?.addEventListener('click', () => {
    const checked = document.querySelector('.row-checkbox:checked');
    if (!checked) return;

    modAEliminar = checked.dataset.id;
    const row = document.getElementById(`row-${modAEliminar}`);
    const nombre = row.querySelector('.nombre-text').textContent;
    
    document.getElementById('deleteModName').textContent = `🗑️ ${nombre}`;
    deleteModal.show();
  });

  // Confirmar Borrar
  document.getElementById('confirmDeleteBtn')?.addEventListener('click', async () => {
    if (!modAEliminar) return;
    
    try {
      const btn = document.getElementById('confirmDeleteBtn');
      btn.disabled = true;
      btn.innerHTML = 'Eliminando...';
      
      const response = await fetch(`/api/mods/${modAEliminar}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (result.success) {
        const row = document.getElementById(`row-${modAEliminar}`);
        row.remove();
        
        btnGlobalBorrar.disabled = true;
        btnGlobalEditar.disabled = true;
        
        if (tableBody.children.length === 0) {
          tableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">No hay mods registrados aún</td></tr>`;
        }
        deleteModal.hide();
      } else {
        alert(`❌ Error: ${result.message}`);
      }
    } catch (error) {
      alert('❌ Error de conexión al eliminar');
    } finally {
      const btn = document.getElementById('confirmDeleteBtn');
      btn.disabled = false;
      btn.innerHTML = 'Eliminar';
      modAEliminar = null;
    }
  });

  document.getElementById('deleteModal')?.addEventListener('hidden.bs.modal', () => {
    modAEliminar = null;
  });
});