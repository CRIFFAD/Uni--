import SM from './supabase.js';

const $ = (id) => document.getElementById(id);
let adminUser = null;
let users = [], listings = [], posts = [], overview = null, activity = [];

function escapeHTML(value=''){
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function dateLabel(value){
  if(!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'});
}
function timeAgo(value){
  const mins = Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/60000));
  if(mins<1)return 'Just now';
  if(mins<60)return `${mins}m ago`;
  if(mins<1440)return `${Math.floor(mins/60)}h ago`;
  return `${Math.floor(mins/1440)}d ago`;
}
function showToast(message,error=false){
  const el=$('toast'); el.textContent=message; el.classList.toggle('error',error); el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'),2600);
}
function initials(name='User'){return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();}
function guardDenied(message='This page is only available to Uni𝕏 administrators.'){
  $('access-state').innerHTML=`<div class="access-mark">U</div><h2>Access restricted</h2><p>${escapeHTML(message)}</p><a href="index.html" style="color:#0F3D26;font-weight:700;margin-top:12px">Return to Uni𝕏</a>`;
}
function setView(view){
  document.querySelectorAll('.view').forEach(el=>el.classList.toggle('active',el.id===`view-${view}`));
  document.querySelectorAll('.side-link[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
  const names={overview:'Overview',users:'Users',content:'Content management',marketplace:'Marketplace',analytics:'Analytics',settings:'Settings'};
  $('page-title').textContent=names[view]||'Overview';
  $('sidebar').classList.remove('open');
}
function renderGrowth(){
  const days=[];
  for(let i=6;i>=0;i--){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);days.push(d);}
  const counts=days.map(day=>users.filter(u=>{const d=new Date(u.created_at);return d.toDateString()===day.toDateString()}).length);
  const max=Math.max(1,...counts);
  $('growth-chart').innerHTML=days.map((day,i)=>`<div class="chart-column"><div class="bar-track"><div class="bar" style="height:${Math.max(3,counts[i]/max*100)}%"></div></div><small>${day.toLocaleDateString('en',{weekday:'short'})}</small></div>`).join('');
}
function renderBreakdown(){
  const types=['news','announcement','event','media'];
  const labels={news:'News',announcement:'Announcements',event:'Events',media:'Campus media'};
  const counts=types.map(t=>({type:t,count:posts.filter(p=>p.type===t).length}));
  const max=Math.max(1,...counts.map(x=>x.count));
  $('content-breakdown').innerHTML=counts.map(x=>`<div class="break-row"><div class="break-meta"><span>${labels[x.type]}</span><span>${x.count}</span></div><div class="break-track"><div class="break-fill" style="width:${x.count/max*100}%"></div></div></div>`).join('');
}
function renderActivity(target='recent-activity'){
  const symbols={'User joined':'♙','New listing':'◇','New news':'▤','New announcement':'▤','New event':'▦','New media':'▧'};
  $(target).innerHTML=activity.length?activity.map(a=>`<div class="activity-item"><div class="activity-symbol">${symbols[a.kind]||'•'}</div><div class="activity-copy"><strong>${escapeHTML(a.label)}</strong><small>${escapeHTML(a.kind)}</small></div><span class="activity-time">${timeAgo(a.created_at)}</span></div>`).join(''):'<div class="empty-state">No recent activity found.</div>';
}
function renderUsers(){
  const q=$('user-search').value.toLowerCase(), role=$('role-filter').value;
  const rows=users.filter(u=>(role==='all'||u.role===role)&&[u.name,u.email,u.dept].some(v=>(v||'').toLowerCase().includes(q)));
  $('users-count').textContent=`${users.length} accounts`; $('side-users').textContent=users.length;
  $('users-table').innerHTML=rows.length?rows.map(u=>`<tr><td><div class="user-cell"><span class="table-avatar">${escapeHTML(initials(u.name))}</span><span><strong>${escapeHTML(u.name||'Unnamed user')}</strong><br><small>${escapeHTML(u.email||'')}</small></span></div></td><td>${escapeHTML(u.dept||'—')}</td><td><span class="role-pill ${escapeHTML(u.role||'student')}">${escapeHTML(u.role||'student')}</span></td><td>${dateLabel(u.created_at)}</td></tr>`).join(''):'<tr><td colspan="4" class="empty-state">No matching accounts.</td></tr>';
}
function renderPosts(){
  const q=$('post-search').value.toLowerCase(), type=$('post-filter').value;
  const rows=posts.filter(p=>(type==='all'||p.type===type)&&(p.title||'').toLowerCase().includes(q));
  $('posts-count').textContent=`${posts.length} posts`;
  $('posts-table').innerHTML=rows.length?rows.map(p=>`<tr><td><strong>${escapeHTML(p.title)}</strong></td><td><span class="type-pill">${escapeHTML(p.type)}</span></td><td>${p.pinned?'Yes':'No'}</td><td>${dateLabel(p.created_at)}</td></tr>`).join(''):'<tr><td colspan="4" class="empty-state">No matching content.</td></tr>';
}
function renderListings(){
  const q=$('listing-search').value.toLowerCase(), status=$('listing-filter').value;
  const rows=listings.filter(l=>(status==='all'||(l.status||'available')===status)&&[l.title,l.category].some(v=>(v||'').toLowerCase().includes(q)));
  $('listings-count').textContent=`${listings.length} listings`;
  $('listings-table').innerHTML=rows.length?rows.map(l=>`<tr><td><strong>${escapeHTML(l.title)}</strong></td><td>${escapeHTML(l.category)}</td><td>₦${Number(l.price||0).toLocaleString('en-NG')}</td><td><span class="status-pill">${escapeHTML(l.status||'available')}</span></td><td>${dateLabel(l.created_at)}</td></tr>`).join(''):'<tr><td colspan="5" class="empty-state">No matching listings.</td></tr>';
}
function renderAll(){
  $('stat-users').textContent=overview.users.toLocaleString();$('stat-listings').textContent=overview.listings.toLocaleString();$('stat-posts').textContent=overview.posts.toLocaleString();$('stat-rsvps').textContent=overview.rsvps.toLocaleString();
  $('analytics-users').textContent=overview.users.toLocaleString();$('analytics-listings').textContent=overview.listings.toLocaleString();$('analytics-posts').textContent=overview.posts.toLocaleString();$('analytics-rsvps').textContent=overview.rsvps.toLocaleString();
  renderGrowth();renderBreakdown();renderActivity();renderActivity('analytics-activity');renderUsers();renderPosts();renderListings();
}
async function loadDashboard(){
  $('refresh-btn').disabled=true;
  try{
    [overview,users,listings,posts,activity]=await Promise.all([
      SM.adminGetOverview(),SM.adminGetUsers(),SM.adminGetListings(),SM.adminGetPosts(),SM.adminGetRecentActivity()
    ]);
    renderAll();
  }catch(error){
    console.error('Uni𝕏 admin dashboard load failed:',error);
    showToast(error.message||'Could not load dashboard data. Check Supabase permissions.',true);
  }finally{$('refresh-btn').disabled=false;}
}

document.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.view)));
document.querySelectorAll('[data-go]').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.go)));
$('refresh-btn').addEventListener('click',loadDashboard);
$('mobile-menu').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
$('user-search').addEventListener('input',renderUsers);$('role-filter').addEventListener('change',renderUsers);
$('post-search').addEventListener('input',renderPosts);$('post-filter').addEventListener('change',renderPosts);
$('listing-search').addEventListener('input',renderListings);$('listing-filter').addEventListener('change',renderListings);
$('logout-btn').addEventListener('click',async()=>{if(confirm('Log out of Uni𝕏?')){await SM.logOut();location.href='index.html';}});
$('today-date').textContent=new Date().toLocaleDateString('en-NG',{weekday:'short',day:'numeric',month:'short',year:'numeric'});

SM.onAuthChange(async user=>{
  if(!user){location.href='auth.html';return;}
  if(user.role!=='admin'){guardDenied();return;}
  adminUser=user;
  $('admin-name').textContent=user.name||'Administrator';
  $('admin-email').textContent=user.email||'';
  $('admin-initials').textContent=initials(user.name);
  $('welcome-name').textContent=(user.name||'Admin').split(' ')[0];
  $('settings-email').textContent=user.email||'—';
  $('access-state').hidden=true;
  $('app-shell').hidden=false;
  await loadDashboard();
});
