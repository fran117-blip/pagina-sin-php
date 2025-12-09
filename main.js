const app = {
    // =========================================
    // 1. CONFIGURACIÓN Y DATOS INICIALES (MOCK DATA)
    // =========================================
    
    // Catálogo de MODELOS
    truckCatalog: {
        "Freightliner": { models: ["Cascadia", "Columbia", "M2 112", "FLD 120", "Coronado"] },
        "Kenworth": { models: ["T680", "T660", "T800", "W900", "K270"] },
        "International": { models: ["LT Series", "ProStar", "LoneStar", "HX Series"] },
        "Volvo": { models: ["VNL 860", "VNL 760", "VNR", "VHD"] },
        "Scania": { models: ["Serie R", "Serie S", "Serie G", "Serie P"] },
        "Mack": { models: ["Anthem", "Granite", "Pinnacle", "TerraPro"] },
        "Peterbilt": { models: ["579", "389", "567", "379"] },
        "Mercedes-Benz": { models: ["Actros", "Arocs", "Atego", "Zetros"] },
        "Volkswagen": { models: ["Constellation", "Delivery", "Meteor", "Worker"] },
        "Iveco": { models: ["Stralis", "S-Way", "Trakker", "Eurocargo"] }
    },

    // Datos por defecto si es la primera vez que se abre
    defaultPersonnel: [
        { id: 1, name: "Admin General", email: "admin@test.com", password: "1234", role: "Administrador" },
        { id: 2, name: "Juan Mecánico", email: "oper@test.com", password: "1234", role: "Operador" }
    ],

    defaultUnits: [
        { truckId: "T-101", brand: "Freightliner", model: "Cascadia", year: 2022 },
        { truckId: "T-102", brand: "Kenworth", model: "T680", year: 2020 },
        { truckId: "T-105", brand: "International", model: "ProStar", year: 2019 },
        { truckId: "T-200", brand: "Volvo", model: "VNL 760", year: 2021 }
    ],

    // Variables de Estado
    tasks: [],
    personnel: [],
    units: [],
    currentUser: null,
    currentTaskId: null,
    tempImages: [], 
    myChart: null, 

    // =========================================
    // 2. INICIALIZACIÓN
    // =========================================
    init: () => {
        document.addEventListener('DOMContentLoaded', () => {
            // Cargar tema guardado
            if (localStorage.getItem('theme') === 'dark') {
                document.body.classList.add('dark-mode');
            }
            
            // Inicializar LocalStorage si está vacío
            if(!localStorage.getItem('personnel')) {
                localStorage.setItem('personnel', JSON.stringify(app.defaultPersonnel));
            }
            if(!localStorage.getItem('units')) {
                localStorage.setItem('units', JSON.stringify(app.defaultUnits));
            }
            if(!localStorage.getItem('tasks')) {
                localStorage.setItem('tasks', JSON.stringify([]));
            }

            app.updateThemeIcon();
            app.initSelectors();
        });
    },

    loadData: () => {
        // Cargar datos desde LocalStorage en lugar de PHP
        app.personnel = JSON.parse(localStorage.getItem('personnel')) || [];
        app.units = JSON.parse(localStorage.getItem('units')) || [];
        app.tasks = JSON.parse(localStorage.getItem('tasks')) || [];

        // Refrescar vistas activas
        if (!document.getElementById('view-admin-dashboard').classList.contains('hidden')) app.renderAdminDash();
        if (!document.getElementById('view-admin-reports').classList.contains('hidden')) app.renderAdminReports();
        if (!document.getElementById('view-admin-assignments').classList.contains('hidden')) app.renderAdminAssign();
        if (!document.getElementById('view-operator-tasks').classList.contains('hidden')) app.renderOpTasks();
        if (!document.getElementById('view-operator-history').classList.contains('hidden')) app.renderOpHistory();
        if (!document.getElementById('view-admin-personnel').classList.contains('hidden')) app.renderPersonnel();
    },

    saveData: (key, data) => {
        localStorage.setItem(key, JSON.stringify(data));
        app.loadData(); // Recargar para actualizar UI
    },

    // =========================================
    // 3. AUTENTICACIÓN (LOCAL)
    // =========================================
    login: (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const pass = document.getElementById('password').value;
        const btn = e.target.querySelector('button');
        
        btn.innerText = "Verificando...";
        btn.disabled = true;

        // Simulación de delay de red
        setTimeout(() => {
            app.loadData(); // Aseguramos tener los usuarios cargados
            const user = app.personnel.find(u => u.email === email && u.password === pass);

            if (user) {
                app.currentUser = {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    viewRole: (user.role === 'Administrador') ? 'admin' : 'operator'
                };
                
                document.getElementById('login-view').classList.add('hidden');
                document.getElementById('main-layout').classList.remove('hidden');
                app.updateUI();

                Swal.fire({
                    icon: 'success',
                    title: '¡Bienvenido!',
                    text: `Sesión iniciada como ${app.currentUser.name}`,
                    timer: 2000,
                    showConfirmButton: false
                });
            } else {
                app.showToast("Credenciales incorrectas", "error");
            }
            btn.innerText = "Iniciar Sesión";
            btn.disabled = false;
        }, 500);
    },

    logout: () => {
        Swal.fire({
            title: '¿Cerrar Sesión?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Sí, salir'
        }).then((result) => {
            if (result.isConfirmed) {
                location.reload();
            }
        });
    },

    checkFleetStatus: () => {
        Swal.fire({
            title: 'Rastreo de Unidad',
            text: 'Ingresa el N° Económico (Ej: T-105):',
            input: 'text',
            inputValue: 'T-',
            showCancelButton: true,
            confirmButtonText: 'Buscar',
            confirmButtonColor: '#2563eb'
        }).then((result) => {
            if (result.isConfirmed && result.value) {
                app.loadData();
                const truckId = result.value.trim();
                
                // Buscar si existe la unidad
                const unitExists = app.units.find(u => u.truckId === truckId);
                
                if (!unitExists) {
                    Swal.fire('Error', 'Unidad no encontrada en inventario', 'error');
                    return;
                }

                // Buscar si tiene tareas pendientes
                const activeTask = app.tasks.find(t => t.truckId === truckId && t.status === 'pending');

                if (activeTask) {
                    Swal.fire({
                        icon: 'warning',
                        title: 'Unidad en Mantenimiento',
                        html: `La unidad <b>${truckId}</b> está en el taller.<br>Sistema: ${activeTask.system}<br>Mecánico: ${activeTask.operator}`
                    });
                } else {
                    Swal.fire({
                        icon: 'success',
                        title: 'Unidad Disponible',
                        text: `La unidad ${truckId} está operativa y lista para trabajar.`
                    });
                }
            }
        });
    },

    // =========================================
    // 4. GESTIÓN DE PERSONAL (LOCAL)
    // =========================================
    submitAddPersonnel: (e) => {
        e.preventDefault();
        const newUser = {
            id: Date.now(), // ID único basado en tiempo
            name: document.getElementById('new-p-name').value,
            email: document.getElementById('new-p-email').value,
            password: "1234", // Contraseña por defecto
            role: document.getElementById('new-p-role').value
        };
        
        app.personnel.push(newUser);
        app.saveData('personnel', app.personnel);
        app.showToast("Usuario creado exitosamente");
        app.closeModals();
    },

    delUser: (id) => {
        if (id === app.currentUser.id) {
            Swal.fire('Error', 'No puedes eliminarte a ti mismo', 'error');
            return;
        }
        Swal.fire({
            title: '¿Dar de baja?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Sí, borrar'
        }).then((result) => {
            if (result.isConfirmed) {
                app.personnel = app.personnel.filter(u => u.id !== id);
                app.saveData('personnel', app.personnel);
                Swal.fire('¡Eliminado!', 'Usuario borrado.', 'success');
            }
        });
    },

    resetUserPass: (id) => {
        const user = app.personnel.find(u => u.id === id);
        if(user) {
            user.password = "1234";
            app.saveData('personnel', app.personnel);
            Swal.fire('¡Hecho!', 'Contraseña restaurada a 1234', 'success');
        }
    },

    // =========================================
    // 5. GESTIÓN DE TAREAS (LOCAL)
    // =========================================
    submitAssign: (e) => {
        e.preventDefault();
        
        const brand = document.getElementById('assign-brand').value;
        const model = document.getElementById('assign-model').value;
        const truckId = document.getElementById('assign-truck-id').value;
        const desc = document.getElementById('assign-desc').value;

        if (!truckId) {
            Swal.fire('Falta Información', 'Selecciona una unidad.', 'warning');
            return;
        }

        const newTask = {
            id: Date.now(),
            brand: brand,
            model: model,
            unitType: brand + " " + model,
            year: document.getElementById('assign-year').value,
            truckId: truckId,
            type: document.getElementById('assign-service-type').value,
            system: document.getElementById('assign-system').value,
            priority: document.getElementById('assign-prio').value,
            desc: desc,
            operator: document.getElementById('assign-oper').value,
            status: 'pending',
            date: new Date().toISOString().split('T')[0],
            startTime: '',
            endTime: '',
            duration: '',
            image: '',
            nextService: ''
        };

        app.tasks.unshift(newTask); // Agregar al inicio
        app.saveData('tasks', app.tasks);
        
        Swal.fire('¡Orden Generada!', 'Asignada correctamente.', 'success');
        app.closeModals();
    },

    submitReport: (e) => {
        e.preventDefault();

        const start = document.getElementById('rep-start-time').value;
        const end = document.getElementById('rep-end-time').value;
        const nextDate = document.getElementById('rep-next-date').value;
        
        if (start && end && start >= end) {
            Swal.fire('Error', 'Hora fin debe ser mayor a inicio', 'error');
            return;
        }

        // Si es una tarea existente (completar orden)
        if (app.currentTaskId) {
            const taskIndex = app.tasks.findIndex(t => t.id === app.currentTaskId);
            if (taskIndex > -1) {
                app.tasks[taskIndex].desc = document.getElementById('rep-desc').value;
                app.tasks[taskIndex].date = document.getElementById('rep-date').value;
                app.tasks[taskIndex].startTime = start;
                app.tasks[taskIndex].endTime = end;
                app.tasks[taskIndex].duration = app.calcDuration(start, end);
                app.tasks[taskIndex].image = JSON.stringify(app.tempImages);
                app.tasks[taskIndex].nextService = nextDate;
                app.tasks[taskIndex].status = 'completed';
                app.tasks[taskIndex].type = document.getElementById('rep-type').value; // Actualizar tipo si cambió
            }
        } else {
            // Si es un reporte nuevo manual (no asignado previamente)
            const brand = document.getElementById('rep-brand').value;
            const model = document.getElementById('rep-model').value;
            
            const newTask = {
                id: Date.now(),
                brand: brand,
                model: model,
                unitType: brand + " " + model,
                year: document.getElementById('rep-year').value,
                truckId: document.getElementById('rep-truck-id').value,
                system: document.getElementById('rep-system').value,
                priority: document.getElementById('rep-prio-select').value || 'Media',
                operator: app.currentUser.name,
                type: document.getElementById('rep-type').value,
                desc: document.getElementById('rep-desc').value,
                date: document.getElementById('rep-date').value,
                startTime: start,
                endTime: end,
                duration: app.calcDuration(start, end),
                image: JSON.stringify(app.tempImages),
                nextService: nextDate,
                status: 'completed'
            };
            app.tasks.unshift(newTask);
        }

        app.saveData('tasks', app.tasks);
        Swal.fire('¡Guardado!', 'Reporte registrado exitosamente.', 'success');
        app.closeModals();
    },

    deleteTask: (id) => {
        Swal.fire({
            title: '¿Eliminar registro?',
            text: "Esta acción borrará la orden permanentemente.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Sí, borrar'
        }).then((result) => {
            if (result.isConfirmed) {
                app.tasks = app.tasks.filter(t => t.id !== id);
                app.saveData('tasks', app.tasks);
                Swal.fire('¡Borrado!', 'Registro eliminado.', 'success');
            }
        });
    },

    // =========================================
    // 6. UI HELPERS Y SELECTORES
    // =========================================
    initSelectors: () => {
        ['assign', 'rep'].forEach(prefix => {
            const s = document.getElementById(`${prefix}-brand`);
            if (s) { 
                s.innerHTML = '<option value="">-- Marca --</option>'; 
                Object.keys(app.truckCatalog).forEach(k => s.innerHTML += `<option value="${k}">${k}</option>`); 
            }
        });
    },

    onBrandChange: (prefix) => {
        const brand = document.getElementById(`${prefix}-brand`).value;
        const modelSel = document.getElementById(`${prefix}-model`);
        const yearSel = document.getElementById(`${prefix}-year`);
        const truckSelect = document.getElementById(`${prefix}-truck-id`); 
        
        modelSel.innerHTML = '<option value="">-- Modelo --</option>'; modelSel.disabled = true;
        yearSel.innerHTML = '<option value="">-- Año --</option>'; yearSel.disabled = true;
        truckSelect.innerHTML = '<option value="">-- Primero elige Modelo --</option>'; truckSelect.disabled = true;

        if (brand && app.truckCatalog[brand]) {
            modelSel.disabled = false;
            app.truckCatalog[brand].models.forEach(m => modelSel.innerHTML += `<option value="${m}">${m}</option>`);
        }
    },

    onModelChange: (prefix) => {
        const brand = document.getElementById(`${prefix}-brand`).value;
        const model = document.getElementById(`${prefix}-model`).value;
        const yearSel = document.getElementById(`${prefix}-year`);
        const truckSelect = document.getElementById(`${prefix}-truck-id`); 

        yearSel.innerHTML = '<option value="">-- Año --</option>'; yearSel.disabled = false;
        for (let y = 2025; y >= 2010; y--) yearSel.innerHTML += `<option value="${y}">${y}</option>`;

        truckSelect.innerHTML = '<option value="">-- Seleccionar Unidad --</option>';
        truckSelect.disabled = true;

        if (brand && model) {
            truckSelect.disabled = false;
            // Filtrar unidades locales
            const unidadesExactas = app.units.filter(u => u.brand === brand && u.model === model);
            
            if (unidadesExactas.length > 0) {
                unidadesExactas.forEach(u => {
                    truckSelect.innerHTML += `<option value="${u.truckId}">${u.truckId}</option>`;
                });
            } else {
                truckSelect.innerHTML = '<option value="">Sin unidades de este modelo</option>';
                // Opcional: permitir agregar manualmente si no existe
                // truckSelect.innerHTML += '<option value="NUEVA">-- Nueva --</option>';
            }
        }
    },

    toggleNextServiceField: () => {
        const t = document.getElementById('rep-type').value;
        const div = document.getElementById('div-next-service');
        if(div) div.style.display = (t === 'Preventivo') ? 'block' : 'none';
    },

    openAssignModal: () => {
        document.getElementById('assign-brand').value = '';
        document.getElementById('assign-model').innerHTML = '<option>--</option>'; document.getElementById('assign-model').disabled = true;
        document.getElementById('assign-year').disabled = true;
        document.getElementById('assign-truck-id').innerHTML = '<option>-- Primero Modelo --</option>'; document.getElementById('assign-truck-id').disabled = true;
        document.getElementById('assign-desc').value = '';
        
        const s = document.getElementById('assign-oper'); s.innerHTML = ''; 
        app.personnel.filter(p => p.role === 'Operador').forEach(p => s.innerHTML += `<option value="${p.name}">${p.name}</option>`);
        app.openModal('modal-assign');
    },

    openReportModal: (id) => {
        app.currentTaskId = id;
        app.tempImages = []; 
        document.getElementById('file-preview-grid').innerHTML = ''; 
        document.getElementById('modal-rep-title').innerText = "Completar Orden";
        document.getElementById('div-machine-select').classList.add('hidden');
        document.getElementById('rep-date').valueAsDate = new Date();
        app.toggleNextServiceField();
        app.openModal('modal-report');
    },

    openNewReportModal: () => {
        app.currentTaskId = null;
        app.tempImages = [];
        document.getElementById('file-preview-grid').innerHTML = ''; 
        document.getElementById('rep-desc').value = '';
        
        document.getElementById('modal-rep-title').innerText = "Registro Nuevo";
        document.getElementById('div-machine-select').classList.remove('hidden');
        document.getElementById('rep-date').valueAsDate = new Date();
        app.toggleNextServiceField();
        
        // Rellenar selectores del modal de reporte nuevo
        ['rep'].forEach(prefix => {
             const s = document.getElementById(`${prefix}-brand`);
             if (s) { 
                 s.classList.remove('hidden');
                 s.innerHTML = '<option value="">-- Marca --</option>'; 
                 Object.keys(app.truckCatalog).forEach(k => s.innerHTML += `<option value="${k}">${k}</option>`);
                 
                 // Reactivar los listeners para este modal
                 s.onchange = () => app.onBrandChange('rep');
                 document.getElementById(`${prefix}-model`).onchange = () => app.onModelChange('rep');
             }
        });
        
        // Mostrar los selects ocultos en el HTML original
        const container = document.getElementById('div-machine-select');
        const selects = container.querySelectorAll('select');
        selects.forEach(sel => sel.classList.remove('hidden'));
        selects.forEach(sel => sel.classList.add('input-std')); // Añadir estilo si faltaba

        app.openModal('modal-report');
    },

    openModal: (id) => document.getElementById(id).style.display = 'flex',
    closeModals: () => document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none'),

    handleFilePreview: (input) => {
        const grid = document.getElementById('file-preview-grid');
        grid.innerHTML = ''; 
        app.tempImages = []; 

        if (input.files) {
            Array.from(input.files).forEach(file => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    app.tempImages.push(e.target.result);
                    const div = document.createElement('div');
                    div.style.backgroundImage = `url(${e.target.result})`;
                    div.style.backgroundSize = 'cover';
                    div.style.backgroundPosition = 'center';
                    div.style.height = '80px';
                    div.style.borderRadius = '8px';
                    div.style.border = '1px solid #ddd';
                    grid.appendChild(div);
                };
                reader.readAsDataURL(file);
            });
        }
    },

    calcDuration: (start, end) => {
        if (!start || !end) return "0h 0m";
        const [h1, m1] = start.split(':').map(Number);
        const [h2, m2] = end.split(':').map(Number);
        let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diff < 0) diff += 1440; 
        return `${Math.floor(diff/60)}h ${diff%60}m`;
    },

    // =========================================
    // 7. RENDERS Y GRÁFICAS
    // =========================================
    toggleTheme: () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
        app.updateThemeIcon();
        if (!document.getElementById('view-admin-dashboard').classList.contains('hidden')) app.renderAdminDash();
    },

    updateThemeIcon: () => {
        const icon = document.getElementById('theme-icon');
        if (icon) icon.className = document.body.classList.contains('dark-mode') ? 'ri-sun-line' : 'ri-moon-line';
    },

    toggleSidebar: () => {
        document.getElementById('sidebar').classList.toggle('active');
        document.getElementById('sidebar-overlay').classList.toggle('active');
    },

    updateUI: () => {
        if (window.innerWidth > 768) {
            document.querySelector('.desktop-only-user-info').style.display = 'block';
            document.getElementById('user-name').innerText = app.currentUser.name;
            document.getElementById('user-role').innerText = app.currentUser.role.toUpperCase();
        }
        document.getElementById('header-avatar').innerText = app.currentUser.name.substring(0, 2).toUpperCase();
        const nav = document.getElementById('nav-menu');
        nav.innerHTML = '';
        
        if (app.currentUser.viewRole === 'admin') {
            nav.innerHTML = `
                <div class="nav-item active" onclick="app.switchView('admin-dashboard', this)"><i class="ri-dashboard-line"></i> Dashboard</div>
                <div class="nav-item" onclick="app.switchView('admin-assignments', this)"><i class="ri-truck-line"></i> Monitor Activo</div>
                <div class="nav-item" onclick="app.switchView('admin-reports', this)"><i class="ri-file-list-line"></i> Historial</div>
                <div class="nav-item" onclick="app.switchView('admin-personnel', this)"><i class="ri-group-line"></i> Personal</div>
            `;
            app.switchView('admin-dashboard');
        } else {
            nav.innerHTML = `
                <div class="nav-item active" onclick="app.switchView('operator-tasks', this)"><i class="ri-tools-line"></i> Mis Órdenes</div>
                <div class="nav-item" onclick="app.switchView('operator-history', this)"><i class="ri-history-line"></i> Historial</div>
            `;
            app.switchView('operator-tasks');
        }
    },

    switchView: (viewName, el) => {
        if (el) { 
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active')); 
            el.classList.add('active'); 
        }
        document.getElementById('sidebar').classList.remove('active');
        document.getElementById('sidebar-overlay').classList.remove('active');

        const views = document.querySelectorAll('[id^="view-"]');
        views.forEach(v => v.classList.add('hidden'));
        document.getElementById('view-' + viewName).classList.remove('hidden');

        // Refrescar datos al cambiar de vista
        app.loadData();
    },

    showToast: (msg, type = 'success') => {
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true
        });
        Toast.fire({ icon: type, title: msg });
    },

    renderPersonnel: () => {
        const tbody = document.querySelector('#personnel-table tbody');
        if(!tbody) return;
        tbody.innerHTML = '';
        app.personnel.forEach(p => {
            const btns = p.id === app.currentUser.id ? '' : `
                <div class="flex gap-2">
                    <button class="btn btn-sm" style="background:#f59e0b; color:white;" onclick="app.resetUserPass(${p.id})" title="Resetear Clave"><i class="ri-key-2-line"></i></button>
                    <button class="btn btn-delete btn-sm" onclick="app.delUser(${p.id})" title="Eliminar"><i class="ri-delete-bin-line"></i></button>
                </div>`;
            const roleDisplay = p.role === 'Administrador' ? 'Jefe de Taller' : 'Mecánico';
            tbody.innerHTML += `<tr><td>${p.email}</td><td>${p.name}</td><td><span class="badge badge-purple">${roleDisplay}</span></td><td>${btns}</td></tr>`;
        });
    },
    
    renderAdminDash: () => {
        const completed = app.tasks.filter(t => t.status === 'completed');
        const pending = app.tasks.filter(t => t.status === 'pending');
        
        const kpiTotal = document.getElementById('kpi-total');
        if(kpiTotal) kpiTotal.innerText = app.tasks.length;
        document.getElementById('kpi-pending').innerText = pending.length;
        document.getElementById('kpi-completed').innerText = completed.length;

        // Alertas
        const alertsDiv = document.getElementById('dashboard-alerts-container'); 
        alertsDiv.innerHTML = '';
        const today = new Date().toISOString().split('T')[0];
        app.tasks.forEach(t => {
            if (t.nextService && t.nextService <= today && t.status === 'completed') {
                alertsDiv.innerHTML += `
                    <div class="card fade-in" style="background: #fee2e2; border-left: 4px solid #ef4444; color: #991b1b; margin-bottom: 1rem; padding: 1rem; display: flex; align-items: center; gap: 10px;">
                        <i class="ri-alarm-warning-fill" style="font-size: 1.5rem;"></i>
                        <div><strong>¡Atención!</strong> La unidad <b>${t.truckId}</b> requiere servicio preventivo hoy o está vencida.</div>
                    </div>`;
            }
        });
        
        const tbody = document.querySelector('#admin-table tbody');
        tbody.innerHTML = '';
        app.tasks.slice(0, 5).forEach(t => {
            const statusBadge = t.status === 'completed' ? 'badge-success' : 'badge-warning';
            const statusText = t.status === 'completed' ? 'Completado' : 'En Taller';
            tbody.innerHTML += `<tr><td class="font-bold">${t.truckId}</td><td>${t.system}</td><td>${t.priority}</td><td><span class="badge ${statusBadge}">${statusText}</span></td></tr>`;
        });

        // GRÁFICA DE PARETO
        const canvas = document.getElementById('servicesChart');
        if(!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const counts = {};
        app.tasks.forEach(t => counts[t.type] = (counts[t.type] || 0) + 1);
        const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const labels = sorted.map(e => e[0]);
        const dataVals = sorted.map(e => e[1]);

        if (app.myChart) app.myChart.destroy();

        const isDark = document.body.classList.contains('dark-mode');
        const textColor = isDark ? '#ffffff' : '#64748b';

        app.myChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Servicios',
                    data: dataVals,
                    backgroundColor: ['#ef4444', '#f59e0b', '#2563eb', '#10b981'],
                    borderRadius: 5
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    title: { display: true, text: 'Frecuencia (Pareto)', color: textColor }
                },
                scales: {
                    x: { ticks: { color: textColor }, grid: { color: isDark ? '#334155' : '#e2e8f0' } },
                    y: { ticks: { color: textColor }, grid: { display: false } }
                }
            }
        });
    },

    renderAdminAssign: () => {
        const tbody = document.querySelector('#assignments-table tbody');
        tbody.innerHTML = '';
        const active = app.tasks.filter(t => t.status === 'pending');
        if (active.length === 0) { document.getElementById('no-assignments').classList.remove('hidden'); }
        else {
            document.getElementById('no-assignments').classList.add('hidden');
            active.forEach(t => {
                tbody.innerHTML += `<tr><td>${t.operator}</td><td>${t.truckId} (${t.unitType})</td><td>${t.system}</td><td><small>${t.desc}</small></td><td><button class="btn btn-delete btn-sm" onclick="app.deleteTask(${t.id})">Cancelar</button></td></tr>`;
            });
        }
    },

    renderAdminReports: () => { app.filterReports(); },
    filterReports: () => {
        const search = document.getElementById('search-input').value.toLowerCase();
        const statusFilter = document.getElementById('filter-status').value;
        const tbody = document.querySelector('#full-reports-table tbody');
        tbody.innerHTML = '';

        const filtered = app.tasks.filter(t => {
            const matchSearch = t.truckId.toLowerCase().includes(search) || t.operator.toLowerCase().includes(search);
            const matchStatus = statusFilter === 'all' ? true : t.status === statusFilter;
            return matchSearch && matchStatus;
        });

        filtered.forEach(t => {
            let actions = t.status === 'completed' 
                ? `<div class="flex gap-2"><button class="btn btn-outline btn-sm" onclick="app.viewDoc(${t.id})" title="Imprimir"><i class="ri-printer-line"></i></button><button class="btn btn-delete btn-sm" onclick="app.deleteTask(${t.id})" title="Eliminar"><i class="ri-delete-bin-line"></i></button></div>` 
                : `<button class="btn btn-delete btn-sm" onclick="app.deleteTask(${t.id})">Cancelar</button>`;
            const statusClass = t.status === 'completed' ? 'badge-success' : 'badge-warning';
            tbody.innerHTML += `<tr><td>${t.id}</td><td>${t.date || '-'}</td><td><strong>${t.truckId}</strong></td><td>${t.type}</td><td>${t.startTime || '-'}</td><td>${t.duration || '-'}</td><td>${t.operator}</td><td><span class="badge ${statusClass}">${t.status}</span></td><td>${actions}</td></tr>`;
        });
    },

    renderOpTasks: () => {
        const div = document.getElementById('operator-tasks-list');
        div.innerHTML = '';
        const myPending = app.tasks.filter(t => t.operator === app.currentUser.name && t.status === 'pending');
        const myCompleted = app.tasks.filter(t => t.operator === app.currentUser.name && t.status === 'completed');
        
        const stats = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 2rem;">
                <div class="card" style="margin:0; border-left: 4px solid var(--warning); padding: 1rem;">
                    <div class="text-muted text-sm font-bold uppercase">Pendientes</div>
                    <div class="font-bold" style="font-size: 1.5rem;">${myPending.length}</div>
                </div>
                <div class="card" style="margin:0; border-left: 4px solid var(--success); padding: 1rem;">
                    <div class="text-muted text-sm font-bold uppercase">Finalizados</div>
                    <div class="font-bold" style="font-size: 1.5rem;">${myCompleted.length}</div>
                </div>
            </div>`;
        div.innerHTML += stats;

        if (myPending.length === 0) { document.getElementById('op-empty-state').classList.remove('hidden'); }
        else {
            document.getElementById('op-empty-state').classList.add('hidden');
            myPending.forEach(t => {
                const prioClass = t.priority === 'Alta' ? 'prio-high' : 'prio-low';
                div.innerHTML += `<div class="card task-card fade-in"><div><div class="flex items-center gap-2 mb-1"><span class="badge ${prioClass}">${t.priority}</span> <span class="text-muted text-sm">Orden #${t.id}</span></div><div class="font-bold">${t.unitType} - ${t.truckId}</div><div class="text-sm text-primary font-bold">${t.system}</div><div class="text-sm text-muted">${t.desc}</div></div><button class="btn btn-primary" onclick="app.openReportModal(${t.id})">Realizar</button></div>`;
            });
        }
    },

    renderOpHistory: () => {
        const tbody = document.querySelector('#operator-history-table tbody');
        tbody.innerHTML = '';
        const myCompleted = app.tasks.filter(t => t.operator === app.currentUser.name && t.status === 'completed');
        myCompleted.forEach(t => {
            tbody.innerHTML += `<tr><td>${t.date}</td><td>${t.truckId}</td><td>${t.system}</td><td><button class="btn btn-outline btn-sm" onclick="app.viewDoc(${t.id})">Ver</button></td></tr>`;
        });
    },

    // =========================================
    // 8. LÓGICA DE DOCUMENTO Y EXPORTAR
    // =========================================
    viewDoc: (id) => {
        const t = app.tasks.find(x => x.id == id); if (!t) return;
        document.getElementById('doc-id').innerText = t.id; document.getElementById('doc-maq').innerText = t.truckId; document.getElementById('doc-unit-type').innerText = t.unitType; document.getElementById('doc-year').innerText = t.year; document.getElementById('doc-fecha').innerText = t.date; document.getElementById('doc-resp').innerText = t.operator; document.getElementById('doc-service-type').innerText = t.type; document.getElementById('doc-system').innerText = t.system; document.getElementById('doc-time-range').innerText = `${t.startTime} - ${t.endTime}`; document.getElementById('doc-duration').innerText = t.duration; document.getElementById('doc-desc').innerText = t.desc; document.getElementById('doc-next-service').innerText = t.nextService || 'N/A';
        const imgContainer = document.getElementById('doc-image-container'); imgContainer.innerHTML = ''; 
        let imagesArray = []; try { if (t.image && t.image.startsWith('[')) imagesArray = JSON.parse(t.image); else if (t.image) imagesArray = [t.image]; } catch (e) { imagesArray = []; }
        if (imagesArray.length > 0) { let html = '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">'; imagesArray.forEach(src => { html += `<img src="${src}" style="width:100%; height:180px; object-fit:contain; border:1px solid #eee; border-radius:4px;">`; }); html += '</div>'; imgContainer.innerHTML = html; } else { imgContainer.innerHTML = '<span class="text-muted">Sin evidencia fotográfica</span>'; } app.switchView('documento');
    },

    exportToCSV: () => { if (app.tasks.length === 0) { app.showToast("Sin datos", "error"); return; } let csv = "data:text/csv;charset=utf-8,\uFEFFID,Unidad,Tipo,Sistema,Servicio,Fecha,Operador,Estado,Desc\n"; app.tasks.forEach(t => csv += `${t.id},${t.truckId},${t.unitType},${t.system},${t.type},${t.date},${t.operator},${t.status},${(t.desc||"").replace(/,/g," ")}\n`); const link = document.createElement("a"); link.href = encodeURI(csv); link.download = "reporte.csv"; document.body.appendChild(link); link.click(); document.body.removeChild(link); app.showToast("Descargando..."); },

    backToDash: () => {
        if(app.currentUser.viewRole === 'admin') app.switchView('admin-reports');
        else app.switchView('operator-history');
    }
};

app.init();