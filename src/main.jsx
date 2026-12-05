import {KpiTabs, KpiSection} from './KpiGrowth';
import {SavingsPanel} from './SavingsPanel.jsx';
import IncomePanel from './IncomePanel.jsx';
import {SavingGenre} from './SavingGenre.jsx';
import {InsuranceGenre} from './InsuranceGenre.jsx';
import React,{useState,useEffect,useMemo} from 'react';import{createRoot}from'react-dom/client';
import {Wallet,Target,CalendarDays,Plus,ChartNoAxesCombined,Repeat,BookOpen,X,ChevronDown,ChevronUp,ChevronLeft,ChevronRight,Camera,Trash2,Edit3,Save,Check,Search,SlidersHorizontal,TrendingUp,TrendingDown,Notebook,CalendarClock,Receipt,Download,Upload,Info,HeartHandshake,Settings2,ClipboardList,Gift, Circle,CheckCircle2,ExternalLink} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,PieChart,Pie,Cell} from 'recharts';
import {categories,names,parseMemo,won,today,ym,uid} from './catalog';import {supabase,configReady} from './supabase';import './style.css';
const sameSnapshot=(a,b)=>{const order=x=>Array.isArray(x)?x.map(order):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,order(x[k])])):x;return JSON.stringify(order(a))===JSON.stringify(order(b))};
const REVIEW_OPTIONS=[
 {value:'good',label:'좋아요',color:'green'},
 {value:'okay',label:'그럭저럭',color:'yellow'},
 {value:'bad',label:'별로예요',color:'red'}
];
const REVIEW_FOLDERS=[{value:'inbox',label:'인박스',color:'neutral'},...REVIEW_OPTIONS];
function ReviewRatingPicker({value,onChange,showReset=false}){
 return <div className="review-rating-picker" role="group" aria-label="소비 만족도">
 {REVIEW_OPTIONS.map(option=><button type="button" key={option.value} className={'review-choice review-'+option.color} aria-pressed={value===option.value} onClick={()=>onChange(option.value)}><span className="review-color-dot" aria-hidden="true"/>{option.label}</button>)}
 {showReset&&value&&<button type="button" className="review-reset" onClick={()=>onChange(null)}>평가 취소</button>}
 </div>
}
function SpikeLogEditor({date,initialNote='',onSave,onCancel}){
 const [note,setNote]=useState(initialNote);
 return <div className="spike-log-editor"><label htmlFor={'spike-log-'+date}>그날 무슨 일이 있었어?</label><textarea id={'spike-log-'+date} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="왜 이렇게 돈을 썼는지, 그날의 일이나 기분을 적어봐 ㅋㅋ"/><div className="spike-log-actions"><button type="button" className="primary" disabled={!note.trim()} onClick={()=>onSave(note.trim())}><Save size={15}/> 로그 저장</button>{onCancel&&<button type="button" className="secondary" onClick={onCancel}>취소</button>}</div></div>
}
function NoSpendPraiseEditor({month,initialNote='',onSave}){
 const [note,setNote]=useState(initialNote);
 const [editing,setEditing]=useState(!initialNote.trim());
 const saved=initialNote.trim();
 const save=()=>{const cleaned=note.trim();if(!cleaned)return;onSave(cleaned);setNote(cleaned);setEditing(false);};
 return <div className="no-spend-praise">
  <div className="no-spend-praise-heading"><strong>💜 무지출 칭찬해!</strong>{!editing&&saved&&<button type="button" className="secondary" onClick={()=>setEditing(true)}><Edit3 size={14}/> 수정</button>}</div>
  {editing?<><label className="sr-only" htmlFor={'no-spend-praise-'+month}>이번 달 무지출 칭찬</label>
  <textarea id={'no-spend-praise-'+month} rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="오늘도 잘 참았다! 나에게 해주고 싶은 칭찬을 적어봐 ㅋㅋ"/>
  <div className="no-spend-praise-actions"><button type="button" className="primary" disabled={!note.trim()||note.trim()===saved} onClick={save}><Save size={15}/> 칭찬 저장</button>{saved&&<button type="button" className="secondary" onClick={()=>{setNote(initialNote);setEditing(false)}}>취소</button>}</div>
  </>:<p className="no-spend-praise-saved">{saved}</p>}
 </div>
}
function NoSpendPraiseLogEdit({month,initialNote,onSave,onCancel}){
 const [note,setNote]=useState(initialNote);
 return <div className="no-spend-praise-log-edit">
  <textarea aria-label={month+' 무지출 칭찬 수정'} rows={3} value={note} onChange={e=>setNote(e.target.value)}/>
  <div className="spike-log-actions"><button type="button" className="primary" disabled={!note.trim()||note.trim()===initialNote.trim()} onClick={()=>onSave(note.trim())}><Save size={14}/> 저장</button><button type="button" className="secondary" onClick={onCancel}>취소</button></div>
 </div>
}
const START={insurance:{policies:[],claims:[]},saving:{goals:[],accounts:[],records:[],monthlyTargets:{},categoryPlans:{},settings:{}},income:{goal:3000000,started:today(),strategies:[],sales:[],receipts:[],sim:[],history:[]},noSpendPraises:{},spikeLogs:{},expenses:[],fixed:[],fixedSavings:[],tax:[],budgets:{},monthlyBudget:1000000,monthlyBudgets:{},categoryBudgetsByMonth:{},goals:{},savedViews:[],plans:[],budgetCalculations:{},kpiTargets:{noSpendDays:12,reserve:0},kpiSettings:{}};
function normalizeInsuranceData(input){if(!input||typeof input!=='object')return input;const fixExpense=e=>e.category==='구독'&&(e.subcategory==='보험료'||(e.items||[]).some(i=>i.type==='보험료'))?{...e,category:'보험비',subcategory:'',items:(e.items||[]).map(i=>i.type==='보험료'?{...i,type:''}:i)}:e;return {...input,expenses:Array.isArray(input.expenses)?input.expenses.map(fixExpense):[],fixed:Array.isArray(input.fixed)?input.fixed.map(f=>f.category==='보험료'?{...f,category:'보험비'}:f):[],goals:input.goals||{}};}
function Icon({type,...p}){const map={up:TrendingUp,down:TrendingDown,only:Notebook};const Comp=map[type]||Info;return <Comp {...p}/>}
function GenreHeader({genre,onChange}){
 return <header className="flow-genre-header">
 <strong className="flow-genre-title">{genre==='income'?'Income':genre==='saving'?'Saving':genre==='insurance'?'Insurance':'Spend'} <span>Flow</span></strong>
 <label className="flow-genre-picker"><span className="flow-genre-sr-only">장르 선택</span>
 <select aria-label="장르 선택" value={genre} onChange={e=>onChange(e.target.value)}>
 <option value="spend">SPEND</option><option value="income">INCOME</option><option value="saving">SAVING</option><option value="insurance">INSURANCE</option>
 </select></label>
 </header>;
}
function App({initialStore,onPersist,onLogout,accountEmail}){const [store,setStore]=useState(()=>({...START,...initialStore}));const [genre,setGenre]=useState('spend');const [tab,setTab]=useState('예산');const [planEditor,setPlanEditor]=useState(null);const [expenseTypeFilter,setExpenseTypeFilter]=useState('planned');const [classificationPeriod,setClassificationPeriod]=useState('period');const [planFilter,setPlanFilter]=useState('전체');const [planInnerTab,setPlanInnerTab]=useState('list');const [calcOpen,setCalcOpen]=useState(null);const [calcHistoryOffset,setCalcHistoryOffset]=useState(1);const [calcTotalOpen,setCalcTotalOpen]=useState(false);const [month,setMonth]=useState(ym(today()));const [editor,setEditor]=useState(null);const [notice,setNotice]=useState('');const [refOpen,setRefOpen]=useState(false);const [refCat,setRefCat]=useState('식료품');const [subTab,setSubTab]=useState('fixed');const [fixedFilter,setFixedFilter]=useState('전체');const [selectedDate,setSelectedDate]=useState(today());const [expandedBudget,setExpandedBudget]=useState(null);const [budgetSort,setBudgetSort]=useState(null);const [period,setPeriod]=useState('month');const [metric,setMetric]=useState('amount');const [analysisCat,setAnalysisCat]=useState(null);const [analysisType,setAnalysisType]=useState('category');const [analysisDetail,setAnalysisDetail]=useState(null);const [reviewFolder,setReviewFolder]=useState('inbox');const [analysisExpensesOpen,setAnalysisExpensesOpen]=useState(false);const [spendInsightTab,setSpendInsightTab]=useState('spike');const [editingSpikeLogDate,setEditingSpikeLogDate]=useState(null);const [editingPraiseLogMonth,setEditingPraiseLogMonth]=useState(null);const [fixedEditor,setFixedEditor]=useState(null);const [taxEditor,setTaxEditor]=useState(null);const [showSettings,setShowSettings]=useState(false);const [showKPI,setShowKPI]=useState(false);
const initialRender=React.useRef(true);
useEffect(()=>{if(initialRender.current){initialRender.current=false;return}onPersist(store)},[store,onPersist]);
const update=(key,value)=>setStore(s=>({...s,[key]:typeof value==='function'?value(s[key]):value}));
const saveSaving=React.useCallback(value=>setStore(s=>({...s,saving:value})),[]);
const saveInsurance=React.useCallback(value=>setStore(s=>({...s,insurance:value})),[]);
const plans=store.plans||[];const planned=plans.filter(p=>p.status==='planned');const plannedMine=planned.filter(p=>p.payer==='나').reduce((a,p)=>a+Number(p.amount||0),0);const plannedOthers=planned.filter(p=>p.payer!=='나').reduce((a,p)=>a+Number(p.amount||0),0);const editPlan=(p=null)=>setPlanEditor(p||{id:uid(),name:'',date:today(),category:'생활용품',subcategory:'',amount:'',payer:'나',status:'planned',url:''});const savePlan=(p)=>{if(!p.name.trim()||!Number(p.amount)||Number(p.amount)<=0)return notify('계획 이름과 금액을 입력해줘.');const rawUrl=(p.url||'').trim();let finalUrl='';if(rawUrl){try{const candidate=new URL(/^https?:\/\//i.test(rawUrl)?rawUrl:'https://'+rawUrl);if(!['https:','http:'].includes(candidate.protocol)||!candidate.hostname)throw Error('invalid');finalUrl=candidate.href;}catch{return notify('링크는 올바른 웹 주소로 입력해줘.');}}p={...p,url:finalUrl};update('plans',a=>{const list=a||[];return list.some(x=>x.id===p.id)?list.map(x=>x.id===p.id?p:x):[...list,p]});setPlanEditor(null);notify('계획을 저장했어.')};const togglePlan=(p)=>update('plans',a=>(a||[]).map(x=>x.id===p.id?{...x,status:x.status==='done'?'planned':'done'}:x));const planMonthExpenses=(c,d)=>store.expenses.filter(e=>e.category===c&&ym(e.date)===ym(d)).reduce((a,e)=>a+Number(e.amount),0);const planRemaining=(c,d)=>Number((store.categoryBudgetsByMonth?.[ym(d)]||store.budgets||{})[c]||0)-planMonthExpenses(c,d);
const monthExpenses=useMemo(()=>store.expenses.filter(e=>ym(e.date)===month),[store.expenses,month]);const monthTotal=monthExpenses.reduce((s,e)=>s+Number(e.amount),0);const monthFixed=store.fixed.filter(f=>f.active!==false&&f.monthly).reduce((s,f)=>s+Number(f.amount),0);const fixedFilterOptions=['전체',...new Set(['통신비','보험비','AI','클라우드','기타',...store.fixed.map(f=>f.category).filter(Boolean)])];const filteredFixed=store.fixed.filter(f=>fixedFilter==='전체'||f.category===fixedFilter);const filteredFixedMonthly=filteredFixed.filter(f=>f.active!==false&&f.monthly).reduce((s,f)=>s+Number(f.amount||0),0);const activeBudget=store.monthlyBudgets?.[month] ?? (month===ym(today()) ? store.monthlyBudget : '');const activeCategoryBudgets=store.categoryBudgetsByMonth?.[month] ?? (month===ym(today())?store.budgets:{});const remaining=Number(activeBudget||0)-monthTotal;const daysLeft=month===ym(today())?Math.max(1,new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate()-new Date().getDate()+1):Math.max(1,new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate());const periodLabels={week:'7일',month:'이번 달',three:'3개월',six:'6개월',year:'1년'};
const changeMonth=n=>{const d=new Date(`${month}-01T12:00:00`);d.setMonth(d.getMonth()+n);const next=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;setMonth(next);setSelectedDate(next+'-01')};
const notify=x=>{setNotice(x);setTimeout(()=>setNotice(''),2800)};
const saveExpense=x=>{if(!x.category||!Number(x.amount)||Number(x.amount)<=0)return notify('카테고리와 금액을 확인해줘.');const data={...x,amount:Number(x.amount),items:x.items||[],consumptionType:x.planId?'planned':(x.consumptionType||'unknown')};setStore(current=>({...current,expenses:current.expenses.some(e=>e.id===data.id)?current.expenses.map(e=>e.id===data.id?data:e):[data,...current.expenses],plans:data.planId?(current.plans||[]).map(p=>p.id===data.planId?{...p,status:'done',expenseId:data.id,purchasedAt:data.date}:p):(current.plans||[])}));setEditor(null);notify(data.planId?'계획 소비로 등록했어.':'지출 기록을 저장했어.');};
const deleteExpense=id=>{if(window.confirm('이 지출을 삭제할까?')){setStore(a=>({...a,expenses:a.expenses.filter(e=>e.id!==id),plans:(a.plans||[]).map(p=>p.expenseId===id?{...p,status:'planned',expenseId:null,purchasedAt:null}:p)}));setEditor(null)}};
const showEditor=(e=null)=>{setEditor(e||{id:uid(),date:today(),category:'식료품',subcategory:'',amount:'',memo:'',receipt:'',items:[]});setRefOpen(false)};
const purchasePlan=p=>{if(p.payer!=='나'){notify('다른 사람이 지출할 계획은 내 지출에 기록하지 않아.');return;}if(p.expenseId&&store.expenses.some(e=>e.id===p.expenseId)){notify('이미 지출로 등록된 계획이야.');return;}showEditor({id:uid(),date:today(),category:p.category,subcategory:p.subcategory||'',amount:p.amount,memo:p.name,receipt:'',items:[],planId:p.id,consumptionType:'planned'});};
const classifyExpense=(id,type)=>update('expenses',a=>a.map(e=>e.id===id?{...e,consumptionType:e.planId?'planned':type}:e));
const rateExpense=(id,rating)=>update('expenses',a=>a.map(e=>e.id===id?{...e,reviewRating:rating,reviewedAt:rating?new Date().toISOString():null}:e));
const monthCat=c=>monthExpenses.filter(e=>e.category===c).reduce((s,e)=>s+Number(e.amount),0);
const periodExpenses=useMemo(()=>{const now=new Date(`${today()}T12:00:00`);let from=new Date(now);if(period==='week')from.setDate(now.getDate()-6);if(period==='month')from=new Date(now.getFullYear(),now.getMonth(),1);if(period==='three')from=new Date(now.getFullYear(),now.getMonth()-2,1);if(period==='six')from=new Date(now.getFullYear(),now.getMonth()-5,1);if(period==='year')from=new Date(now.getFullYear(),now.getMonth()-11,1);return store.expenses.filter(e=>new Date(`${e.date}T12:00:00`)>=from&&new Date(`${e.date}T12:00:00`)<=now)},[store.expenses,period]);
const periodSum=periodExpenses.reduce((s,e)=>s+Number(e.amount),0);
const categorySums=names.map(c=>({name:c,amount:periodExpenses.filter(e=>e.category===c).reduce((s,e)=>s+Number(e.amount),0)})).filter(x=>x.amount>0).sort((a,b)=>b.amount-a.amount);
const goalsFor=c=>({...categories[c],...store.goals[c]});
const getGoal=(c,t)=>store.goals[c]?.[t]||(['up','down','only'].find(k=>categories[c][k]?.includes(t)))||'only';
const itemDetails=(c)=>periodExpenses.filter(e=>e.category===c).flatMap(e=>{const detailed=(e.items||[]).filter(it=>it.type).map(it=>({...it,date:e.date,expenseId:e.id}));if(detailed.length)return detailed;return e.subcategory?[{id:`${e.id}-sub`,item:e.memo||e.subcategory,amount:Number(e.amount||0),type:e.subcategory,date:e.date,expenseId:e.id}]:[]}).reduce((r,it)=>{const obj=r.find(x=>x.name===it.type);if(obj){obj.items.push(it);obj.amount+=Number(it.amount||0)}else r.push({name:it.type,amount:Number(it.amount||0),items:[it]});return r},[]);
const saveBudget=(c,val)=>update('categoryBudgetsByMonth',o=>({...o,[month]:{...(o?.[month]??activeCategoryBudgets),[c]:val}}));
const saveMonthlyBudget=val=>update('monthlyBudgets',o=>({...o,[month]:val}));
const applyCategoryBudgetTotal=()=>{const entries=Object.values(activeCategoryBudgets||{}).filter(v=>v!==''&&v!==null&&v!==undefined);if(!entries.length){notify('카테고리별 예산을 먼저 설정해줘.');return;}const total=entries.reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0);if(Number(activeBudget)>0&&!window.confirm(`카테고리 예산 합계 ${won(total)}을(를) ${Number(month.slice(5))}월 전체 예산에 적용할까? 기존 월 전체 예산 ${won(activeBudget)}이(가) 변경돼.`))return;saveMonthlyBudget(String(total));notify(`월 전체 예산에 ${won(total)} 반영했어.`)};
const copyPreviousBudget=()=>{const d=new Date(`${month}-01T12:00:00`);d.setMonth(d.getMonth()-1);const prev=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;const prevTotal=store.monthlyBudgets?.[prev] ?? (prev===ym(today())?store.monthlyBudget:undefined);const prevCats=store.categoryBudgetsByMonth?.[prev] ?? (prev===ym(today())?store.budgets:undefined);if(prevTotal===undefined && !prevCats){notify('지난달 저장된 예산이 없어. 지난달로 이동해 먼저 입력해줘.');return;}if(!window.confirm(`${prev.slice(0,4)}년 ${Number(prev.slice(5))}월 예산을 ${Number(month.slice(5))}월로 복사할까? 현재 달의 예산 설정은 덮어써져.`))return;setStore(s=>({...s,monthlyBudgets:{...(s.monthlyBudgets||{}),...(prevTotal!==undefined?{[month]:String(prevTotal)}:{})},categoryBudgetsByMonth:{...(s.categoryBudgetsByMonth||{}),...(prevCats?{[month]:{...prevCats}}:{})}}));notify('지난달 예산을 복사했어.');};
const saveFixed=f=>{if(!f.name||!Number(f.amount))return notify('이름과 금액을 입력해줘.');update('fixed',a=>a.some(x=>x.id===f.id)?a.map(x=>x.id===f.id?f:x):[...a,f]);setFixedEditor(null)};
const saveSavings=(item,linked)=>{const record={...item,id:uid(),createdAt:new Date().toISOString()};setStore(s=>({...s,fixedSavings:[...(s.fixedSavings||[]),record],fixed:linked?s.fixed.map(f=>f.id===linked.id?{...f,amount:record.newAmount}:f):s.fixed}));notify('절감 기록을 저장했어.')};const deleteSavings=id=>update('fixedSavings',a=>(a||[]).filter(x=>x.id!==id));
 const saveTax=t=>{if(!t.name||!t.date)return notify('세목과 날짜를 입력해줘.');update('tax',a=>a.some(x=>x.id===t.id)?a.map(x=>x.id===t.id?t:x):[...a,t]);setTaxEditor(null)};
const dayRows=store.expenses.filter(e=>e.date===selectedDate);
const scheduledFor=date=>{const day=Number(date.slice(8,10));return store.fixed.filter(f=>f.active!==false&&Number(f.day)===day&&f.frequency==='monthly')};
function expenseRows(es){return es.length?<div className="txs">{[...es].sort((a,b)=>b.date.localeCompare(a.date)).map(e=><button key={e.id} className="tx" onClick={()=>showEditor(e)}><span className="tx-date">{e.date.slice(5)}</span><span className="tx-main"><b>{e.memo?.trim()?.split('\n')[0]||e.category}</b><small>{[e.category,e.subcategory].filter(Boolean).join(' · ')}</small></span><strong>{won(e.amount)}</strong><ChevronRight size={15}/></button>)}</div>:<p className="muted small">아직 기록이 없어. + 입력 버튼으로 추가해봐.</p>}
const dayOfWeek=['일','월','화','수','목','금','토'];
const renderCalendar=()=>{const first=new Date(`${month}-01T12:00:00`);const offset=first.getDay();const last=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();const cells=[...Array(offset).fill(null),...Array.from({length:last},(_,i)=>i+1)];return <><div className="calendar-head">{dayOfWeek.map(x=><span key={x}>{x}</span>)}</div><div className="calendar-grid">{cells.map((n,i)=>{if(!n)return <div key={'e'+i}/>;const day=`${month}-${String(n).padStart(2,'0')}`;const dayExpenses=store.expenses.filter(e=>e.date===day);const sum=dayExpenses.reduce((s,e)=>s+Number(e.amount),0);const count=dayExpenses.length;const f=scheduledFor(day).length;const t=store.tax.filter(x=>x.date===day).length;return <button key={day} className={'cal-day '+(selectedDate===day?'active':'')} onClick={()=>setSelectedDate(day)}><b>{n}</b>{count>0&&<><small>{Number(sum).toLocaleString("ko-KR")}</small><span className="cal-expense-count">{count}건</span></>}{(f||t)>0&&<span className="dots">{f>0&&<i/>}{t>0&&<i className="purple"/>}</span>}</button>})}</div></>};
const kpiSpend=monthExpenses;
const dayExcluded=e=>Boolean(e.fixedId||e.taxId||e.category==='세금'||(store.fixed||[]).some(f=>f.id===e.fixedId));
const noSpendDays=(()=>{const now=today();const last=month===ym(now)?Number(now.slice(8)):month<ym(now)?new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate():0;const spentDays=new Set(kpiSpend.filter(e=>!dayExcluded(e)&&Number(e.amount)>0).map(e=>e.date));let count=0,streak=0,best=0;for(let d=1;d<=last;d++){const date=month+'-'+String(d).padStart(2,'0');if(!spentDays.has(date)){count++;streak++;best=Math.max(best,streak)}else streak=0;}return {count,streak,best};})();
const targetNoSpend=Number(store.kpiTargets?.[month]?.noSpendDays??store.kpiTargets?.noSpendDays??12);
const targetReserve=Number(store.kpiTargets?.[month]?.reserve??0);
const budgetedCats=names.filter(c=>Number(activeCategoryBudgets[c])>0);
const compliantCats=budgetedCats.filter(c=>monthCat(c)<=Number(activeCategoryBudgets[c])).length;
const monthClassified=kpiSpend.filter(e=>['planned','unplanned'].includes(e.consumptionType));
const monthPlanCount=monthClassified.filter(e=>e.consumptionType==='planned').length;
const monthPlanRate=monthClassified.length?Math.round(monthPlanCount/monthClassified.length*100):null;
const unplannedSum=kpiSpend.filter(e=>e.consumptionType==='unplanned').reduce((s,e)=>s+Number(e.amount||0),0);
const abandonedSum=(store.plans||[]).filter(p=>p.status==='cancelled'&&ym(p.cancelledAt||p.date)===month).reduce((s,p)=>s+Number(p.amount||0),0);
const reduceAmount=(expenses)=>expenses.reduce((sum,e)=>{const items=(e.items||[]).filter(i=>i.type);if(items.length)return sum+items.filter(i=>getGoal(e.category,i.type)==='down').reduce((t,i)=>t+Number(i.amount||0),0);return sum+(e.subcategory&&getGoal(e.category,e.subcategory)==='down'?Number(e.amount||0):0)},0);
const previousMonth=(()=>{const d=new Date(month+'-01T12:00:00');d.setMonth(d.getMonth()-1);return ym(d.toISOString().slice(0,10))})();
const currentReduce=reduceAmount(kpiSpend),previousReduce=reduceAmount(store.expenses.filter(e=>ym(e.date)===previousMonth));
const reduceRate=previousReduce>0?Math.round((previousReduce-currentReduce)/previousReduce*100):null;
const kpiCard=(title,value,foot)=><div className="card spend-kpi-card"><small>{title}</small><strong>{value}</strong><span>{foot}</span></div>;
const renderSpendKPIs=()=> <KpiTabs social={store.growthSocialKpis} onSocialChange={change=>update('growthSocialKpis',change)}>
<section className="spend-kpi-section"><div className="spread section-heading"><h2>이번 달 소비 KPI</h2><small>{month}</small></div>
<KpiSection title="실행 Execution" defaultOpen>
<div className="spend-kpi-goals"><label>무지출 목표 (일)<input type="number" min="0" max="31" value={store.kpiTargets?.[month]?.noSpendDays??store.kpiTargets?.noSpendDays??12} onChange={e=>update('kpiTargets',a=>({...a,[month]:{...(a?.[month]||{}),noSpendDays:e.target.value}}))}/></label></div><div className="spend-kpi-grid">
{kpiCard('무지출 데이',`${noSpendDays.count} / ${targetNoSpend}일`,'고정비·세금 제외, 오늘까지')}
{kpiCard('연속 무지출',`${noSpendDays.streak}일`,`선택 월 최장 ${noSpendDays.best}일`)}
{kpiCard('카테고리 예산 준수',`${compliantCats} / ${budgetedCats.length}개`,'예산을 설정한 카테고리 기준')}
{kpiCard('계획 소비율',monthPlanRate===null?'미집계':`${monthPlanRate}%`,`계획 ${monthPlanCount} / 분류 완료 ${monthClassified.length}건`)}</div></KpiSection>
<KpiSection title="결과 Outcome" defaultOpen><div className="spend-kpi-goals"><label>월말 남길 예산 목표 (원)<input type="number" min="0" value={store.kpiTargets?.[month]?.reserve??0} onChange={e=>update('kpiTargets',a=>({...a,[month]:{...(a?.[month]||{}),reserve:e.target.value}}))}/></label></div><div className="spend-kpi-grid">
{kpiCard('예산 남기기',won(remaining),`월말 목표 ${won(targetReserve)} · ${month===ym(today())?'진행 중':'월별 잔액'}`)}
{kpiCard('줄이기 소비',reduceRate===null?'비교 불가':`${reduceRate>0?'−':reduceRate<0?'+':''}${Math.abs(reduceRate)}%`,`전월 ${won(previousReduce)} → 이번 달 ${won(currentReduce)}`)}</div><div className="card spend-kpi-secondary"><div className="spread"><span>비계획 소비 금액</span><b>{won(unplannedSum)}</b></div><div className="spread"><span>구매 포기 금액</span><b>{won(abandonedSum)}</b></div><p className="muted small">구매 포기 금액은 실제 저축액이 아니야. 미분류 소비는 계획 소비율에 포함하지 않아. 진행 중인 달의 남은 예산은 월말 확정액이 아니야.</p></div></KpiSection></section></KpiTabs>;
const renderConsumptionTypes=()=>{const typeOptions=[['planned','계획 소비'],['unplanned','비계획 소비'],['unknown','미분류']];const chosen=(classificationPeriod==='month'?monthExpenses:periodExpenses).filter(e=>(e.consumptionType||'unknown')===expenseTypeFilter);return <section className="card consumption-types"><h2>소비 유형별 내역</h2><div className="plan-inner-tabs">{typeOptions.map(([v,t])=><button key={v} className={expenseTypeFilter===v?'selected':''} onClick={()=>setExpenseTypeFilter(v)}>{t}</button>)}</div><div className="spread"><small>{classificationPeriod==='month'?month+' 기준':'상단 분석 기간 기준'} · {chosen.length}건</small><strong>{won(chosen.reduce((a,e)=>a+Number(e.amount||0),0))}</strong></div>{chosen.sort((a,b)=>b.date.localeCompare(a.date)).map(e=><div key={e.id} className="consumption-row"><div><b>{e.memo||e.subcategory||e.category}</b><small>{e.date} · {e.category}{e.subcategory?' · '+e.subcategory:''}</small></div><div className="consumption-actions"><strong>{won(e.amount)}</strong>{!e.planId&&<select aria-label="소비 유형 분류" value={e.consumptionType||'unknown'} onChange={ev=>classifyExpense(e.id,ev.target.value)}><option value="unknown">미분류</option><option value="planned">계획 소비 (직접 확인)</option><option value="unplanned">비계획 소비</option></select>}</div></div>)}{!chosen.length&&<p className="muted small">이 유형의 지출 기록이 없어.</p>}<p className="muted small">일반 + 입력은 미분류야. 계획 구매에서 등록한 지출은 자동으로 계획 소비가 돼.</p></section>};
const renderBudget=()=> <div className="page"><div className="topline"><div><h1>예산</h1><p>이번 달의 소비를 계획해요</p></div><div className="budget-top-actions"><button className="iconbtn kpi-launch" aria-label="KPI 관리 열기" title="KPI 관리" onClick={()=>setShowKPI(true)}><Target size={19}/></button><button className="iconbtn" aria-label="데이터 관리" onClick={()=>setShowSettings(true)}><Settings2 size={19}/></button></div></div><MonthSelector month={month} change={changeMonth}/><section className="card hero"><div className="eyebrow">이번 달 남은 예산</div><div className={'mega '+(remaining<0?'bad':'')}>{won(remaining)}</div><div className="progress"><div style={{width:`${Math.min(100,monthTotal/(Number(activeBudget)||1)*100)}%`}}/></div><div className="spread caption"><span>지출 {won(monthTotal)}</span><span>예산 {won(activeBudget)}</span></div><div className="budget-controls"><label className="field">월 전체 예산<input inputMode="numeric" type="number" placeholder="예산 입력" value={activeBudget} onChange={e=>saveMonthlyBudget(e.target.value)} onFocus={e=>e.target.select()}/></label><button type="button" className="secondary copy-budget" onClick={copyPreviousBudget}><Repeat size={15}/> 지난달 예산 복사</button></div></section><div className="duo"><div className="card stat"><small>하루 사용 가능액</small><strong>{won(Math.max(0,remaining)/daysLeft)}</strong><span>남은 {daysLeft}일 기준</span></div><div className="card stat"><small>등록된 월 고정비</small><strong>{won(monthFixed)}</strong><span>결제 일정은 고정비 탭에서</span></div></div><div className="spread section-heading budget-heading"><h2>카테고리별 예산</h2><div className="budget-heading-actions"><button type="button" className={"category-budget-add "+(budgetSort==="alpha"?"sort-active":"")} aria-label="카테고리 가나다순 정렬" title="가나다순 정렬" aria-pressed={budgetSort==="alpha"} onClick={()=>setBudgetSort("alpha")}>ㄱ</button><button type="button" className={"category-budget-add "+(budgetSort==="amount"?"sort-active":"")} aria-label="카테고리 지출액 내림차순 정렬" title="지출액 큰 순" aria-pressed={budgetSort==="amount"} onClick={()=>setBudgetSort("amount")}>↓</button><button type="button" className="category-budget-add" aria-label="카테고리별 예산 합계를 월 전체 예산에 반영" title="카테고리 예산 합계를 월 전체 예산에 반영" onClick={applyCategoryBudgetTotal}><Plus size={17}/></button></div></div>{[...names].sort((a,b)=>budgetSort==="alpha"?a.localeCompare(b,"ko"):budgetSort==="amount"?monthCat(b)-monthCat(a)||a.localeCompare(b,"ko"):0).map(c=>{const used=monthCat(c),lim=Number(activeCategoryBudgets[c]||0),isOpen=expandedBudget===c;return <div className="card budget-row" key={c}><button className="budget-trigger" onClick={()=>setExpandedBudget(isOpen?null:c)}><div className="spread"><b>{c}</b><span>{won(used)} {lim?' / '+won(lim):''} {isOpen?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</span></div><div className="progress slim"><div style={{width:`${lim?Math.min(100,used/lim*100):0}%`,background:lim&&used>lim?'#6d568d':undefined}}/></div><div className="spread caption"><span>{lim?`잔액 ${won(lim-used)} / 하루 사용 가능액 ${won(Math.max(0,lim-used)/daysLeft)}`:'예산 미설정'}</span><span>{lim?`${Math.round(used/lim*100)}%`:'선택사항'}</span></div></button>{isOpen&&<div className="nested"><label className="field">{c} 예산<input type="number" value={activeCategoryBudgets[c]??''} placeholder="설정하지 않아도 돼" onChange={e=>saveBudget(c,e.target.value)}/></label><div className="spread expense-heading"><h3>{month.slice(5)}월 지출 내역</h3><button type="button" className="expense-budget-plus" title="이 카테고리의 월 지출 합계를 예산으로 적용" aria-label={`${c} 월 지출 합계를 예산에 반영`} onClick={()=>{const total=monthCat(c);if(total<=0){notify('합산할 지출 내역이 없어.');return;}const previous=Number(activeCategoryBudgets[c]||0);if(previous!==total&&previous>0&&!window.confirm(`${c} 예산을 ${won(previous)}에서 이번 달 지출 합계 ${won(total)}으로 변경할까?`))return;saveBudget(c,String(total));notify(`${c} 예산에 ${won(total)}을 반영했어.`);}}><Plus size={17}/></button></div>{expenseRows(monthExpenses.filter(e=>e.category===c))}</div>}</div>})}</div>;
const renderSchedule=()=> <div className="page"><div className="topline"><div><h1>일정</h1><p>소비·납부 일정을 날짜별로</p></div></div><div className="card"><MonthSelector month={month} change={changeMonth}/>{renderCalendar()}<div className="legend"><span>● 소비 금액</span><span>◆ 고정비 예정</span><span>● 세금 일정</span></div></div><div className="section-heading"><h2>{selectedDate} 기록</h2><small>총 {won(dayRows.reduce((s,e)=>s+Number(e.amount),0))}</small></div><div className="card"><h3>지출 내역</h3>{expenseRows(dayRows)}</div><div className="card"><h3>예정된 고정비</h3>{scheduledFor(selectedDate).length?scheduledFor(selectedDate).map(f=><div className="spread smallrow" key={f.id}><span>{f.name}</span><b>{won(f.amount)}</b></div>):<p className="muted small">이날 예정된 고정비가 없어.</p>}<h3 style={{marginTop:18}}>세금 일정</h3>{store.tax.filter(t=>t.date===selectedDate).length?store.tax.filter(t=>t.date===selectedDate).map(t=><div className="spread smallrow" key={t.id}><span>{t.name} · {t.kind}</span><b>{t.paid?'완료':t.amount?won(t.amount):'금액 미정'}</b></div>):<p className="muted small">등록된 세금 일정이 없어.</p>}</div></div>;
const renderReview=()=>{
 const expenses=store.expenses||[];
 const counts={inbox:expenses.filter(e=>!REVIEW_OPTIONS.some(o=>o.value===e.reviewRating)).length};
 for(const option of REVIEW_OPTIONS)counts[option.value]=expenses.filter(e=>e.reviewRating===option.value).length;
 const rows=expenses.filter(e=>reviewFolder==='inbox'?!REVIEW_OPTIONS.some(o=>o.value===e.reviewRating):e.reviewRating===reviewFolder).slice().sort((a,b)=>b.date.localeCompare(a.date));
 const total=rows.reduce((sum,e)=>sum+Number(e.amount||0),0);
 return <div className="page review-page">
  <div className="topline"><div><h1>회고</h1><p>지출하고 나서 느낀 만족도를 기록해요</p></div></div>
  <div className="review-folders" role="group" aria-label="소비 평가 폴더">
  {REVIEW_FOLDERS.map(folder=><button type="button" key={folder.value} className={'review-folder review-folder-'+folder.color+(reviewFolder===folder.value?' selected':'')} aria-pressed={reviewFolder===folder.value} onClick={()=>setReviewFolder(folder.value)}>
   <span className="review-folder-name"><span className="review-color-dot" aria-hidden="true"/>{folder.label}</span>
   <strong>{counts[folder.value]}건</strong>
  </button>)}
  </div>
  <div className="card review-list">
   <div className="spread review-list-heading"><div><h2>{REVIEW_FOLDERS.find(x=>x.value===reviewFolder)?.label} 폴더</h2><p className="muted small">{rows.length}건 · {won(total)}</p></div></div>
   {reviewFolder==='inbox'&&rows.length>0&&<p className="muted small review-hint">색상 버튼으로 평가하면 해당 폴더로 자동 이동해요.</p>}
   {rows.length===0?<p className="muted small review-empty">{reviewFolder==='inbox'?'모든 지출을 평가했어요. 새로운 지출이 등록되면 여기에 나타나요.':'이 폴더에는 아직 지출이 없어요.'}</p>:<div className="review-entries">{rows.map(e=><div className="review-entry" key={e.id}>
      <button type="button" className="review-entry-main" onClick={()=>showEditor(e)} title="지출 상세·수정 열기">
       <span className="review-entry-info"><strong>{e.memo?.trim()?.split('\n')[0]||e.category}</strong><small>{e.date} · {e.category}{e.subcategory?' · '+e.subcategory:''}</small></span>
       <b>{won(e.amount)}</b><ChevronRight size={16}/>
      </button>
      {e.reviewNote&&<p className="review-entry-note">{e.reviewNote}</p>}
      <ReviewRatingPicker value={e.reviewRating} onChange={rating=>rateExpense(e.id,rating)} showReset={reviewFolder!=='inbox'}/>
   </div>)}</div>}
  </div>
 </div>
};
const renderAnalysis=()=>{const sum=periodSum;const pieces=categorySums;const detail=analysisCat?itemDetails(analysisCat):[];const catRows=periodExpenses.filter(e=>e.category===analysisCat);const now=new Date(`${today()}T12:00:00`);
const ratedExpenses=periodExpenses.filter(e=>REVIEW_OPTIONS.some(option=>option.value===e.reviewRating));
const ratedCount=ratedExpenses.length;
const ratedAmount=ratedExpenses.reduce((total,e)=>total+Number(e.amount||0),0);
const reviewStats=REVIEW_OPTIONS.map(option=>{const list=ratedExpenses.filter(e=>e.reviewRating===option.value);return {...option,count:list.length,amount:list.reduce((total,e)=>total+Number(e.amount||0),0),percent:ratedCount?list.length/ratedCount*100:0};});
const openReviewFolder=folder=>{setReviewFolder(folder);setTab('회고')};
const spendingDates=periodExpenses.reduce((acc,e)=>{const date=e.date;if(!date||!(Number(e.amount)>0))return acc;const record=acc.get(date)||{date,amount:0,rows:[]};record.amount+=Number(e.amount);record.rows.push(e);acc.set(date,record);return acc;},new Map());
const dailySpends=[...spendingDates.values()].sort((a,b)=>b.amount-a.amount);
const avgSpendingDay=dailySpends.length?dailySpends.reduce((total,d)=>total+d.amount,0)/dailySpends.length:0;
// A spike means at least 150% of the average day with spending, requiring two such days for comparison.
const spikeDays=dailySpends.length<2?[]:dailySpends.filter(d=>d.amount>=avgSpendingDay*1.5).slice(0,5);
const savedSpikeLogs=Object.entries(store.spikeLogs||{}).filter(([date,log])=>date&&log?.note?.trim()).sort(([a],[b])=>b.localeCompare(a));
const saveSpikeLog=(date,note,amount,count)=>{update('spikeLogs',logs=>({...logs,[date]:{...(logs?.[date]||{}),note,amount,count,updatedAt:new Date().toISOString()}}));setEditingSpikeLogDate(null);notify('미친 소비 로그를 저장했어 ㅋㅋ');};
const removeSpikeLog=date=>{if(!window.confirm('이날의 미친 소비 로그를 삭제할까? 지출 기록은 유지돼.'))return;update('spikeLogs',logs=>{const copy={...(logs||{})};delete copy[date];return copy;});setEditingSpikeLogDate(null);};
const currentMonth=today().slice(0,7);
const savedPraiseLogs=Object.entries(store.noSpendPraises||{}).filter(([m,note])=>/^\d{4}-\d{2}$/.test(m)&&typeof note==='string'&&note.trim()).sort(([a],[b])=>b.localeCompare(a));
const savePraiseLog=(m,note)=>{update('noSpendPraises',old=>({...old,[m]:note}));setEditingPraiseLogMonth(null);notify('무지출 칭찬을 저장했어! 💜');};
const deletePraiseLog=m=>{if(!window.confirm(m+' 무지출 칭찬 로그를 삭제할까?'))return;update('noSpendPraises',old=>{const next={...(old||{})};delete next[m];return next;});setEditingPraiseLogMonth(null);};
const currentMonthLastDay=Number(today().slice(8));
const monthExpenseDays=new Set(store.expenses.filter(e=>e.date?.slice(0,7)===currentMonth&&Number(e.amount)>0&&e.date<=today()).map(e=>e.date));
const noSpendStreaks=[];let streakStart=null,streakLength=0;
for(let day=1;day<=currentMonthLastDay;day++){
 const dayKey=currentMonth+'-'+String(day).padStart(2,'0');
 if(!monthExpenseDays.has(dayKey)){if(streakStart===null)streakStart=day;streakLength++;}
 else if(streakLength){noSpendStreaks.push({start:streakStart,end:day-1,length:streakLength});streakStart=null;streakLength=0;}
}
if(streakLength)noSpendStreaks.push({start:streakStart,end:currentMonthLastDay,length:streakLength});
const bestNoSpendStreak=noSpendStreaks.length?Math.max(...noSpendStreaks.map(x=>x.length)):0;
const bestNoSpendRuns=noSpendStreaks.filter(x=>x.length===bestNoSpendStreak&&bestNoSpendStreak>0);
const currentNoSpendRun=noSpendStreaks.find(x=>x.end===currentMonthLastDay)?.length||0;
const formatRunDate=day=>currentMonth.slice(5)+'/'+String(day).padStart(2,'0');


const periodName=period==='week'?'7일':period==='month'?'이번 달':period==='three'?'3개월':period==='six'?'6개월':'1년';
const trendTitle=period==='week'?'최근 7일 일별 지출 추이':period==='month'?'이번 달 일별 지출 추이':period==='three'?'최근 3개월 월별 지출 추이':period==='six'?'최근 6개월 월별 지출 추이':'최근 1년 월별 지출 추이';
const chartData=(()=>{
 if(period==='week'||period==='month'){
  const start=new Date(now);
  if(period==='week')start.setDate(now.getDate()-6);else start.setDate(1);
  const rows=[];
  for(let d=new Date(start);d<=now;d.setDate(d.getDate()+1)){
   const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
   rows.push({label:`${d.getMonth()+1}/${d.getDate()}`,amount:periodExpenses.filter(e=>e.date===key).reduce((a,e)=>a+Number(e.amount||0),0)});
  }
  return rows;
 }
 const count=period==='three'?3:period==='six'?6:12;
 return Array.from({length:count},(_,i)=>{
  const d=new Date(now.getFullYear(),now.getMonth()-(count-1-i),1);
  const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  return {label:`${d.getMonth()+1}월`,amount:periodExpenses.filter(e=>ym(e.date)===key).reduce((a,e)=>a+Number(e.amount||0),0)};
 });
})();return <div className="page"><div className="topline"><div><h1>분석</h1><p>어떤 소비를 늘리고 줄일까?</p></div></div><div className="pillrow">{Object.entries(periodLabels).map(([k,v])=><button key={k} className={'pill '+(period===k?'chosen':'')} onClick={()=>{setPeriod(k);setAnalysisDetail(null);setAnalysisExpensesOpen(false)}}>{v}</button>)}</div><div className="duo"><button type="button" className="card stat analysis-summary-action" aria-expanded={analysisExpensesOpen} onClick={()=>setAnalysisExpensesOpen(x=>!x)}><small>기간 내 총지출</small><strong>{won(sum)}</strong></button><button type="button" className="card stat analysis-summary-action" aria-expanded={analysisExpensesOpen} onClick={()=>setAnalysisExpensesOpen(x=>!x)}><small>지출 건수</small><strong>{periodExpenses.length}건</strong></button></div>{analysisExpensesOpen&&<div className="card analysis-expense-list"><div className="spread"><h3>{periodName} 전체 지출 내역</h3><button type="button" className="iconbtn" aria-label="지출 목록 닫기" onClick={()=>setAnalysisExpensesOpen(false)}><X size={16}/></button></div><p className="muted small">{periodExpenses.length}건 · 총 {won(sum)} · 항목을 누르면 수정할 수 있어.</p>{expenseRows(periodExpenses)}</div>}{analysisCat?<><button className="back" onClick={()=>{setAnalysisCat(null);setAnalysisDetail(null)}}><ChevronLeft size={16}/> 카테고리별 분석</button><div className="card"><div className="spread"><h2>{analysisCat} 상세</h2><b>{won(catRows.reduce((a,e)=>a+Number(e.amount),0))}</b></div><p className="muted small">메모를 분석한 세부 품목 · 금액이 없는 품목은 건수로 확인</p><div className="seg"><button className={metric==='amount'?'sel':''} onClick={()=>setMetric('amount')}>구매 금액</button><button className={metric==='count'?'sel':''} onClick={()=>setMetric('count')}>품목 수</button></div>{Object.entries(categories[analysisCat]).flatMap(([status,arr])=>arr.map(name=>({name,status}))).map(({name,status})=>{const match=detail.find(d=>d.name===name);const value=metric==='amount'?match?.amount||0:match?.items.length||0;const entries=match?.items||[];return <div key={name} className="detailitem"><button className="detailclick" onClick={()=>setAnalysisDetail(analysisDetail===name?null:name)}><span className={'goalmark '+status}>{status==='up'?'↗':status==='down'?'↘':'·'}</span><b>{name}</b><span className="push">{metric==='amount'?won(value):value+'개'}</span>{analysisDetail===name?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</button>{analysisDetail===name&&<div className="nested">{entries.length?entries.map(it=><button className="tx" key={it.id} onClick={()=>showEditor(store.expenses.find(e=>e.id===it.expenseId))}><span className="tx-date">{it.date.slice(5)}</span><span className="tx-main"><b>{it.item}</b><small>원본 지출 열기</small></span><strong>{it.amount===null?'금액 미정':won(it.amount)}</strong></button>):<p className="muted small">분석된 품목이 없어. 기록에 메모를 추가해봐.</p>}</div>}</div>})}<p className="muted small">구매처가 아니라 구매 품목 중심으로 분류해. 상세 금액 미입력 시 원본 총액을 임의로 나누지 않아.</p></div><div className="card"><h2>이 카테고리의 원본 지출</h2>{expenseRows(catRows)}</div></>:<><details className="analysis-accordion"><summary><span>{periodName} 카테고리별 분석</span><ChevronDown size={19}/></summary><div className="card"><div className="spread"><h2>{periodName} 카테고리별 분석</h2><small>행을 누르면 상세</small></div>{pieces.length?<><div className="chart-wrap"><ResponsiveContainer width="100%" height={200}><PieChart><Pie data={pieces.slice(0,8)} dataKey="amount" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={82} paddingAngle={2}>{pieces.slice(0,8).map((_,i)=><Cell key={i} fill={ANALYSIS_CATEGORY_COLORS[i%ANALYSIS_CATEGORY_COLORS.length]}/>)}</Pie><Tooltip formatter={v=>won(v)}/></PieChart></ResponsiveContainer></div>{pieces.map((c,i)=><button className="catline" key={c.name} onClick={()=>{setAnalysisCat(c.name);setAnalysisDetail(null)}}><span>{c.name}</span><div className="tiny-bar"><i style={{width:`${c.amount/sum*100}%`,backgroundColor:ANALYSIS_CATEGORY_COLORS[i%ANALYSIS_CATEGORY_COLORS.length]}}/></div><strong>{won(c.amount)}</strong><ChevronRight size={14}/></button>)}</>:<p className="muted">지출을 입력하면 여기에서 자동 분석해.</p>}</div></details><details className="analysis-accordion"><summary><span>{trendTitle}</span><ChevronDown size={19}/></summary><div className="card"><h2>{trendTitle}</h2><div className="chart-wrap"><ResponsiveContainer width="100%" height={195}><BarChart data={chartData}><CartesianGrid vertical={false} stroke="#ece7f3"/><XAxis dataKey="label" interval={period==='month'?4:0} tick={{fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:10}} width={45} tickFormatter={v=>`${Math.round(v/10000)}만`} axisLine={false} tickLine={false}/><Tooltip formatter={v=>won(v)}/><Bar dataKey="amount" fill="#9d88d1" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></div></details></>}<details className="analysis-accordion"><summary><span>소비 만족도 비율</span><ChevronDown size={19}/></summary><section className="card satisfaction-analysis"><div className="spread"><h2>소비 만족도 비율</h2><small>{periodName} 기준</small></div>
<p className="muted small">평가 완료 {ratedCount}건 · 미평가 {periodExpenses.length-ratedCount}건</p>
{ratedCount>0?<><div className="satisfaction-stacked" role="img" aria-label={reviewStats.map(item=>item.label+' '+item.percent.toFixed(1)+'%').join(', ')}>
{reviewStats.map(item=><div key={item.value} className={'satisfaction-segment satisfaction-'+item.color} style={{width:item.percent+'%'}}/>)}
</div>
<div className="satisfaction-stats">{reviewStats.map(item=><button type="button" key={item.value} className="satisfaction-row" onClick={()=>openReviewFolder(item.value)}>
<span className="satisfaction-name"><i className={'satisfaction-dot satisfaction-'+item.color}/>{item.label}</span>
<span className="satisfaction-metrics"><b>{item.percent.toFixed(1)}%</b><small>{item.count}건 · {won(item.amount)}</small></span><ChevronRight size={15}/>
</button>)}</div>
<p className="muted small">비율은 평가한 지출 {ratedCount}건 중 건수 기준이야. 평가한 지출 합계 {won(ratedAmount)}.</p>
</>:<p className="muted small satisfaction-empty">아직 평가한 소비가 없어. 회고 탭에서 좋아요·그럭저럭·별로예요를 선택해줘.</p>}
{periodExpenses.length>ratedCount&&<button type="button" className="secondary full satisfaction-inbox-link" onClick={()=>openReviewFolder('inbox')}>미평가 지출 회고하기 <ChevronRight size={15}/></button>}
</section></details><details className="analysis-accordion"><summary><span>소비 패턴 발견</span><ChevronDown size={19}/></summary><section className="card spending-insights">
 <h2>소비 패턴 발견</h2>
 <div className="spending-insights-tabs" role="group" aria-label="소비 패턴 분석">
  <button type="button" className={spendInsightTab==='spike'?'selected':''} aria-pressed={spendInsightTab==='spike'} onClick={()=>setSpendInsightTab('spike')}>미친 소비날</button>
  <button type="button" className={spendInsightTab==='no-spend'?'selected':''} aria-pressed={spendInsightTab==='no-spend'} onClick={()=>setSpendInsightTab('no-spend')}>무지출 연속</button>
 </div>
 {spendInsightTab==='spike'?<div className="spending-spike-panel">
  <div className="spread"><h3>미친 소비날</h3><small>{periodName} 기준</small></div>
  <p className="muted small">지출이 있었던 날의 평균 {won(Math.round(avgSpendingDay))}보다 50% 이상 많이 쓴 날을 찾아줘.</p>
  {spikeDays.length?spikeDays.map(d=><div className="spending-spike-day" key={d.date}>
   <div className="spread spending-spike-heading"><b>{d.date}</b><strong>{won(d.amount)}</strong></div>
   <p className="muted small">평균의 {(d.amount/avgSpendingDay).toFixed(1)}배 · {d.rows.length}건</p>
   {expenseRows(d.rows)}
   {!store.spikeLogs?.[d.date]?.note?<SpikeLogEditor key={d.date} date={d.date} initialNote={store.spikeLogs?.[d.date]?.note||''} onSave={note=>saveSpikeLog(d.date,note,d.amount,d.rows.length)} onCancel={store.spikeLogs?.[d.date]?.note?()=>setEditingSpikeLogDate(null):null}/>:<div className="spike-saved-note"><span>그날의 기록</span><p>{store.spikeLogs[d.date].note}</p></div>}
  </div>):<p className="muted small spending-insights-empty">{dailySpends.length<2?'비교할 지출 날짜가 2일 이상 쌓이면 급증한 날을 찾아줄게.':'선택한 기간에 평균의 1.5배 이상 지출한 날이 없어.'}</p>}
 <div className="spike-log-archive">
  <div className="spread"><h3>미친 소비 로그</h3><small>전체 {savedSpikeLogs.length}개</small></div>
  {savedSpikeLogs.length?savedSpikeLogs.map(([date,log])=><div className="spike-log-entry" key={date}>
   <div className="spread"><strong>{date}</strong><b>{won(Number(log.amount)||0)}</b></div>
   {editingSpikeLogDate===date?<SpikeLogEditor key={'archive-'+date} date={date} initialNote={log.note} onSave={note=>saveSpikeLog(date,note,Number(log.amount)||0,Number(log.count)||0)} onCancel={()=>setEditingSpikeLogDate(null)}/>:<>
    <p>{log.note}</p>
    <div className="spike-log-entry-actions"><button type="button" onClick={()=>setEditingSpikeLogDate(date)}><Edit3 size={14}/> 수정</button><button type="button" onClick={()=>removeSpikeLog(date)}><Trash2 size={14}/> 삭제</button></div>
   </>}
  </div>):<p className="muted small">미친 소비날에 글을 남기면 여기 계속 모여. 나중에 돌아보면 재밌겠다! ㅋㅋ</p>}
 </div>
 </div>:<div className="no-spend-panel">
  <div className="spread"><h3>이번 달 연속 무지출</h3><small>{currentMonth.replace('-','년 ')}월</small></div>
  <div className="no-spend-stats">
    <div><small>최장 연속</small><strong>{bestNoSpendStreak}일</strong></div>
    <div><small>현재 연속</small><strong>{currentNoSpendRun}일</strong></div>
    <div><small>총 무지출</small><strong>{currentMonthLastDay-monthExpenseDays.size}일</strong></div>
  </div>
  {bestNoSpendRuns.length?<div className="no-spend-runs"><b>최장 기록 날짜</b>{bestNoSpendRuns.map(run=><p key={run.start}>{formatRunDate(run.start)} ~ {formatRunDate(run.end)} · {run.length}일</p>)}</div>:<p className="muted small spending-insights-empty">이번 달에는 아직 무지출 날짜가 없어.</p>}
  <NoSpendPraiseEditor key={currentMonth+'-'+(store.noSpendPraises?.[currentMonth]||'')} month={currentMonth} initialNote={store.noSpendPraises?.[currentMonth]||''} onSave={note=>savePraiseLog(currentMonth,note)}/>
  <div className="no-spend-praise-archive">
   <div className="spread"><h3>무지출 칭찬 로그</h3><small>전체 {savedPraiseLogs.length}개</small></div>
   {savedPraiseLogs.length?savedPraiseLogs.map(([m,note])=><div className="no-spend-praise-log-entry" key={m}>
    <strong>{m.replace('-','년 ')}월</strong>
    {editingPraiseLogMonth===m?<NoSpendPraiseLogEdit key={m} month={m} initialNote={note} onSave={text=>savePraiseLog(m,text)} onCancel={()=>setEditingPraiseLogMonth(null)}/>:<>
     <p>{note}</p>
     <div className="spike-log-entry-actions"><button type="button" onClick={()=>setEditingPraiseLogMonth(m)}><Edit3 size={14}/> 수정</button><button type="button" onClick={()=>deletePraiseLog(m)}><Trash2 size={14}/> 삭제</button></div>
    </>}
   </div>):<p className="muted small">무지출을 칭찬한 글이 여기 쌓여. 나중에 다시 읽어봐 ㅋㅋ</p>}
  </div>
 </div>}
</section></details></div>};
const renderBills=()=> <div className="page"><div className="topline"><div><h1>고정비 · 세금</h1><p>정기 결제와 개인 납부 일정</p></div></div><div className="seg wide"><button className={subTab==='fixed'?'sel':''} onClick={()=>setSubTab('fixed')}>고정비</button><button className={subTab==='tax'?'sel':''} onClick={()=>setSubTab('tax')}>세금</button><button className={subTab==='savings'?'sel':''} onClick={()=>setSubTab('savings')}>절감</button></div>{subTab==='savings'?<SavingsPanel fixed={store.fixed} changes={store.fixedSavings||[]} onSave={saveSavings} onDelete={deleteSavings}/>:subTab==='fixed'?<><div className="duo"><div className="card stat"><small>{fixedFilter==='전체'?'등록된 월 고정비':`${fixedFilter} 월 고정비 합계`}</small><strong>{won(filteredFixedMonthly)}</strong></div><div className="card stat"><small>{fixedFilter==='전체'?'연간 환산액':`${fixedFilter} 연간 환산액`}</small><strong>{won(filteredFixedMonthly*12)}</strong></div></div><div className="fixed-filter-tags" role="group" aria-label="고정비 항목별 필터">{fixedFilterOptions.map(c=><button type="button" key={c} className={"fixed-filter-tag "+(fixedFilter===c?"active":"")} aria-pressed={fixedFilter===c} onClick={()=>setFixedFilter(c)}>{c}</button>)}</div><button className="primary full" onClick={()=>setFixedEditor({id:uid(),name:'',category:'통신비',amount:'',day:1,frequency:'monthly',active:true,monthly:true})}><Plus size={16}/> 고정비 추가</button>{filteredFixed.map(f=><div className="card" key={f.id}><div className="spread"><div><b>{f.name}</b><p className="muted small">{f.category} · 매월 {f.day}일</p></div><b>{won(f.amount)}</b></div><div className="actions"><button className="secondary" onClick={()=>setFixedEditor(f)}><Edit3 size={14}/> 수정</button><button className="ghost" onClick={()=>{if(window.confirm('삭제할까?'))update('fixed',a=>a.filter(x=>x.id!==f.id))}}><Trash2 size={14}/> 삭제</button><button className="secondary" onClick={()=>showEditor({id:uid(),date:today(),category:f.category==='보험비'?'보험비':'구독',subcategory:f.category==='보험비'?'':f.category,amount:f.amount,memo:f.name,items:[],fixedId:f.id})}>지출 기록</button></div></div>)}{!filteredFixed.length&&<div className="card empty">{store.fixed.length?'선택한 구분에 등록된 고정비가 없어.':'통신비·보험비·AI·클라우드 등 정기결제를 등록해봐.'}</div>}</>:<><div className="card note"><b>개인별 세금 일정</b><p>신고·납부 기한은 개인 상황과 연도에 따라 달라. 정확한 날짜는 고지서·공식 안내를 확인하고 등록해줘.</p></div><button className="primary full" onClick={()=>setTaxEditor({id:uid(),name:'',date:today(),kind:'납부',amount:'',paid:false,category:'국세'})}><Plus size={16}/> 세금 일정 추가</button>{store.tax.sort((a,b)=>a.date.localeCompare(b.date)).map(t=><div className="card" key={t.id}><div className="spread"><div><b>{t.name}</b><p className="muted small">{t.date} · {t.kind} · {t.category}</p></div><strong>{t.amount?won(t.amount):'금액 미정'}</strong></div><div className="actions"><button className="secondary" onClick={()=>setTaxEditor(t)}><Edit3 size={14}/> 수정</button><button className="secondary" onClick={()=>update('tax',a=>a.map(x=>x.id===t.id?{...x,paid:!x.paid}:x))}>{t.paid?'완료 ✓':'완료 표시'}</button><button className="ghost" onClick={()=>{if(window.confirm('삭제할까?'))update('tax',a=>a.filter(x=>x.id!==t.id))}}><Trash2 size={14}/></button>{t.kind==='납부'&&t.amount&&!t.expenseId&&<button className="secondary" onClick={()=>{const e={id:uid(),date:t.date,category:'세금',amount:t.amount,memo:t.name,items:[],taxId:t.id};update('expenses',a=>[e,...a]);update('tax',a=>a.map(x=>x.id===t.id?{...x,paid:true,expenseId:e.id}:x));notify('실제 지출에 한 번만 반영했어.')}}>지출 반영</button>}</div></div>)}{!store.tax.length&&<div className="card empty">개인에게 해당하는 세금 신고·납부일을 등록해줘.</div>}</>}</div>;
const calculations=store.budgetCalculations?.[month]||{};
const calcValue=c=>{const v=calculations[c]||{};const base=Math.max(0,Number(v.price)||0);const count=Math.max(0,Number(v.qty)||0);return Math.round(base*(['daily','count'].includes(v.method)?count:1))};
const calcSum=names.reduce((t,c)=>t+calcValue(c),0);
const changeCalculation=(c,key,value)=>{update('budgetCalculations',old=>{const current=old||{};const monthData=current[month]||{};return {...current,[month]:{...monthData,[c]:{method:'manual',price:'',qty:'',...monthData[c],[key]:value}}}});setCalcTotalOpen(false)};
const previousCalcMonth=(offset=1)=>{const d=new Date(month+'-01T12:00:00');d.setMonth(d.getMonth()-offset);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
const applyCalculatedBudget=()=>{if(calcSum<=0)return notify('먼저 예산 금액을 입력해줘.');if(!window.confirm(`${month} 계산 결과 ${won(calcSum)}을 해당 월 전체 예산과 카테고리별 예산에 반영할까?`))return;update('monthlyBudgets',a=>({...a,[month]:String(calcSum)}));update('categoryBudgetsByMonth',a=>({...a,[month]:{...(a?.[month]||{}),...Object.fromEntries(names.map(c=>[c,String(calcValue(c))]))}}));notify('계산한 예산을 적용했어.')};
const renderBudgetCalculator=()=> <div className="plan-calculator"><MonthSelector month={month} change={changeMonth}/><div className="spread section-heading"><h2>월별 카테고리 예산 계산</h2><small>칸을 채워 계산해요</small></div>{names.map(c=>{const v=calculations[c]||{},method=v.method||'manual';const lastMonth=previousCalcMonth(calcHistoryOffset);const history=store.expenses.filter(e=>e.category===c&&ym(e.date)===lastMonth).sort((a,b)=>b.date.localeCompare(a.date));const historySum=history.reduce((t,e)=>t+Number(e.amount||0),0);return <div key={c} className="card calc-category"><div className="spread calc-category-head"><div className="calc-category-title"><strong>{c}</strong><button type="button" className="calc-search" title={`${lastMonth} ${c} 소비 로그`} aria-label={`${c} 지난달 소비 내역 보기`} onClick={()=>{setCalcOpen(calcOpen===c?null:c);setCalcHistoryOffset(1)}}><Search size={17}/></button></div><b>{won(calcValue(c))}</b></div>{calcOpen===c&&<div className="calc-history"><div className="calc-history-tabs" role="tablist" aria-label={`${c} 이전 3개월 소비 내역`}>{[1,2,3].map(offset=>{const target=previousCalcMonth(offset);const total=store.expenses.filter(e=>e.category===c&&ym(e.date)===target).reduce((sum,e)=>sum+Number(e.amount||0),0);return <button key={offset} type="button" role="tab" aria-selected={calcHistoryOffset===offset} className={calcHistoryOffset===offset?'selected':''} onClick={()=>setCalcHistoryOffset(offset)}><span>{['지난달','지지난달','지지지난달'][offset-1]}</span><small>{Number(target.slice(5))}월 · {won(total)}</small></button>})}</div><div className="spread calc-history-total"><b>{lastMonth} {c} 소비 합계</b><b>{won(historySum)}</b></div>{history.length?history.map(e=><div key={e.id} className="calc-history-row"><div><small>{e.date}</small><span>{e.memo||e.subcategory||e.category}</span>{e.subcategory&&<small>{e.subcategory}</small>}</div><strong>{won(e.amount)}</strong></div>):<p className="muted small">{lastMonth} 지출 기록이 없어.</p>}</div>}<select aria-label={`${c} 계산 방식`} value={method} onChange={e=>changeCalculation(c,'method',e.target.value)}><option value="manual">직접 입력</option><option value="daily">일수 × 금액</option><option value="count">횟수 × 금액</option><option value="fixed">월 고정 금액</option></select><div className="calc-inputs"><label className="field">{method==='daily'?'하루 금액':method==='count'?'1회 금액':method==='fixed'?'월 고정 금액':'예산 금액'}<input type="number" min="0" inputMode="numeric" placeholder="0" value={v.price??''} onChange={e=>changeCalculation(c,'price',e.target.value)}/></label>{['daily','count'].includes(method)&&<label className="field">{method==='daily'?'일수':'횟수'}<input type="number" min="0" inputMode="numeric" placeholder="0" value={v.qty??''} onChange={e=>changeCalculation(c,'qty',e.target.value)}/></label>}</div></div>})}<button className="primary full" onClick={()=>setCalcTotalOpen(true)}><Plus size={17}/> 전체 합계 계산</button>{calcTotalOpen&&<div className="card calc-summary"><small>{month} 예상 월 예산</small><h2>{won(calcSum)}</h2>{names.filter(c=>calcValue(c)>0).map(c=><div className="spread" key={c}><span>{c}</span><strong>{won(calcValue(c))}</strong></div>)}<button className="secondary full" onClick={applyCalculatedBudget}><Check size={16}/> 예산 탭에 적용</button><p className="muted small">적용 버튼을 눌러 확인하기 전까지 기존 예산은 변경되지 않아.</p></div>}</div>;
const renderPlans=()=> <div className="page"><div className="topline"><div><h1>계획</h1><p>잊지 않고 지출을 계획해요</p></div><button className="primary" onClick={()=>editPlan()}><Plus size={16}/> 계획</button></div><div className="plan-inner-tabs"><button className={planInnerTab==='list'?'selected':''} onClick={()=>setPlanInnerTab('list')}>목록</button><button className={planInnerTab==='calc'?'selected':''} onClick={()=>setPlanInnerTab('calc')}>예산 계산</button></div>{planInnerTab==='calc'?renderBudgetCalculator():<><div className="card plan-overview"><small>완료되지 않은 지출 계획</small><div className="duo"><div className="plan-stat"><span>내가 지출할 예정</span><strong>{won(plannedMine)}</strong></div><div className="plan-stat"><span>다른 사람에게 부탁할 예정</span><strong>{won(plannedOthers)}</strong></div></div><p className="muted small">계획 금액은 실제 지출이나 예산 잔액에서 차감되지 않아.</p></div><div className="card"><div className="spread"><h2>계획 목록</h2><small>{planned.length}건 예정</small></div><div className="plan-filters">{['전체','나','엄마','아빠','동생','남친','친구','완료','구매 포기'].map(x=><button key={x} className={planFilter===x?'selected':''} onClick={()=>setPlanFilter(x)}>{x}</button>)}</div>{plans.filter(p=>planFilter==='전체'||(planFilter==='완료'?p.status==='done':planFilter==='구매 포기'?p.status==='cancelled':p.payer===planFilter)).sort((a,b)=>a.date.localeCompare(b.date)).map(p=><div className="plan-row" key={p.id}><button className="plan-check" aria-label={p.status==='done'?'완료 취소':'완료 표시'} onClick={()=>togglePlan(p)}>{p.status==='done'?<CheckCircle2 size={23}/>:<Circle size={23}/>}</button><button className="plan-open" onClick={()=>editPlan(p)}><span className="spread"><b style={{textDecoration:p.status==='done'?'line-through':'none'}}>{p.name}</b><strong>{won(p.amount)}</strong></span><span className="spread"><small>{p.category}{p.subcategory?' · '+p.subcategory:''} · {p.date}</small><small>{p.payer==='나'?'내가 지출':'부탁: '+p.payer}</small></span>{p.payer==='나'&&p.status!=='done'&&<small>해당 월 {p.category} 예산 잔액: {won(planRemaining(p.category,p.date))}</small>}</button>{p.url&&/^https?:\/\//i.test(p.url)&&<a className="plan-link" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} 링크 열기`} title="구매·참고 링크 열기"><ExternalLink size={19}/></a>}{p.status!=='cancelled'&&p.payer==='나'&&!p.expenseId&&<button type="button" className="plan-purchase" onClick={()=>purchasePlan(p)}><Check size={14}/> 구매 완료 → 지출 등록</button>}{p.status!=='cancelled'&&!p.expenseId&&<button type="button" className="plan-cancel" title="구매 포기" onClick={()=>{if(window.confirm('이 계획을 구매 포기로 표시할까?'))update('plans',a=>(a||[]).map(x=>x.id===p.id?{...x,status:'cancelled',cancelledAt:today()}:x))}}>구매 포기</button>}{p.status==='cancelled'&&<button type="button" className="plan-cancel" onClick={()=>update('plans',a=>(a||[]).map(x=>x.id===p.id?{...x,status:'planned',cancelledAt:null}:x))}>포기 취소</button>}{p.expenseId&&<small className="plan-linked">계획 소비 등록 완료</small>}</div>)}{!plans.length&&<p className="muted small">아직 계획이 없어. + 계획을 눌러 추가해봐.</p>}</div></>}</div>;
if(genre==='income')return <><GenreHeader genre={genre} onChange={setGenre}/><IncomePanel value={store.income} onChange={fn=>update('income',fn)}/></>;
if(genre==='saving')return <><GenreHeader genre={genre} onChange={setGenre}/><SavingGenre initialData={store.saving||START.saving} onDataChange={saveSaving} syncStatus="Spend Flow 클라우드 동기화" onSignOut={onLogout} accountEmail={accountEmail}/></>;
if(genre==='insurance')return <><GenreHeader genre={genre} onChange={setGenre}/><InsuranceGenre initialData={store.insurance||START.insurance} onDataChange={saveInsurance}/></>;
return <><GenreHeader genre={genre} onChange={setGenre}/><main className="app">{tab==='예산'?renderBudget():tab==='일정'?renderSchedule():tab==='분석'?renderAnalysis():tab==='회고'?renderReview():tab==='계획'?renderPlans():renderBills()}</main><nav className="bottomnav">{[{label:'예산',Icon:Wallet},{label:'일정',Icon:CalendarDays},{label:'회고',Icon:HeartHandshake},{label:'분석',Icon:ChartNoAxesCombined},{label:'고정비·세금',Icon:Repeat,navLabel:'고정비'},{label:'계획',Icon:ClipboardList}].map(({label,Icon:IC,navLabel})=><button key={label} className={tab===label?'active':''} onClick={()=>setTab(label)}><span><IC size={21}/></span><small>{navLabel||label}</small></button>)}</nav><button className="expense-fab" aria-label="소비 입력" title="소비 입력" onClick={()=>showEditor()}><Plus size={30}/></button>{notice&&<div className="toast">{notice}</div>}
{planEditor&&<PlanModal key={planEditor.id} data={planEditor} onClose={()=>setPlanEditor(null)} onSave={savePlan} onDelete={id=>{if(window.confirm('계획을 삭제할까?')){update('plans',a=>(a||[]).filter(p=>p.id!==id));setPlanEditor(null)}}} remaining={planRemaining} />}
{editor&&<ExpenseModal data={editor} onClose={()=>setEditor(null)} onSave={saveExpense} onDelete={deleteExpense} refOpen={refOpen} setRefOpen={setRefOpen} refCat={refCat} setRefCat={setRefCat} goalsFor={goalsFor} getGoal={getGoal} store={store} setStore={setStore}/>} 
{fixedEditor&&<SimpleModal title="고정비 등록·수정" onClose={()=>setFixedEditor(null)}><label className="field">이름<input value={fixedEditor.name} onChange={e=>setFixedEditor({...fixedEditor,name:e.target.value})} placeholder="예: ChatGPT"/></label><label className="field">구분<select value={fixedEditor.category} onChange={e=>setFixedEditor({...fixedEditor,category:e.target.value})}>{['보험비',...categories['구독'].only].map(c=><option key={c}>{c}</option>)}</select></label><label className="field">금액<input type="number" value={fixedEditor.amount} onChange={e=>setFixedEditor({...fixedEditor,amount:e.target.value})}/></label><label className="field">매월 결제일<select value={fixedEditor.day} onChange={e=>setFixedEditor({...fixedEditor,day:Number(e.target.value)})}>{Array.from({length:31},(_,i)=>i+1).map(day=><option key={day} value={day}>{day}일</option>)}</select></label><button className="primary full" onClick={()=>saveFixed(fixedEditor)}>저장</button></SimpleModal>}
{taxEditor&&<SimpleModal title="세금 일정 등록·수정" onClose={()=>setTaxEditor(null)}><label className="field">세목<input placeholder="예: 재산세" value={taxEditor.name} onChange={e=>setTaxEditor({...taxEditor,name:e.target.value})}/></label><label className="field">구분<select value={taxEditor.category} onChange={e=>setTaxEditor({...taxEditor,category:e.target.value})}>{['국세','지방세','기타'].map(c=><option key={c}>{c}</option>)}</select></label><label className="field">종류<select value={taxEditor.kind} onChange={e=>setTaxEditor({...taxEditor,kind:e.target.value})}><option>납부</option><option>신고</option></select></label><label className="field">예정일<input type="date" value={taxEditor.date} onChange={e=>setTaxEditor({...taxEditor,date:e.target.value})}/></label><label className="field">금액 (선택)<input type="number" value={taxEditor.amount} onChange={e=>setTaxEditor({...taxEditor,amount:e.target.value})}/></label><button className="primary full" onClick={()=>saveTax(taxEditor)}>저장</button></SimpleModal>}
{showKPI&&<SimpleModal title="소비 KPI 관리" onClose={()=>setShowKPI(false)}><div className="kpi-modal-content"><MonthSelector month={month} change={changeMonth}/>{renderSpendKPIs()}</div></SimpleModal>}{showSettings&&<SimpleModal title="데이터 관리" onClose={()=>setShowSettings(false)}><p className="muted small">현재 데이터는 로그인 계정의 Supabase에 동기화돼. 여러 기기에서 동시에 수정하면 마지막으로 저장한 버전이 우선될 수 있어.</p><button className="secondary full" onClick={onLogout}>로그아웃 ({accountEmail})</button><button className="secondary full" onClick={()=>{const blob=new Blob([JSON.stringify(store,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='spend-flow-backup.json';a.click();URL.revokeObjectURL(a.href)}}><Download size={16}/> JSON 백업</button><label className="secondary full file-action"><Upload size={16}/> JSON 복원<input type="file" accept="application/json" hidden onChange={async e=>{try{const obj=JSON.parse(await e.target.files[0].text());if(!Array.isArray(obj.expenses))throw Error('invalid');setStore({...START,...normalizeInsuranceData(obj)});notify('복원했어.')}catch{notify('올바른 백업 파일이 아니야.')}}}/></label><button className="secondary full" onClick={()=>{if(!window.confirm('기존 기록을 유지한 채 예시 데이터를 추가할까?'))return;const d=today();update('expenses',a=>[...a,{id:uid(),date:d,category:'식료품',amount:30000,memo:'소고기 12000\n달걀 8000\n브로콜리 6000\n우유 4000',items:parseMemo('식료품','소고기 12000\n달걀 8000\n브로콜리 6000\n우유 4000')},{id:uid(),date:d,category:'외식',amount:6500,memo:'커피 6500',items:parseMemo('외식','커피 6500')},...a]);notify('예시 2건 추가했어.')}}>샘플 지출 2건 추가</button><button className="danger full" onClick={()=>{if(window.confirm('모든 Spend Flow 데이터를 삭제할까? 되돌릴 수 없어.')){setStore({...START});setShowSettings(false)}}}>전체 데이터 초기화</button></SimpleModal>}</>}
function MonthSelector({month,change}){return <div className="month-selector"><button aria-label="이전 달" onClick={()=>change(-1)}><ChevronLeft size={19}/></button><b>{month.replace('-','년 ')}월</b><button aria-label="다음 달" onClick={()=>change(1)}><ChevronRight size={19}/></button></div>}
function SimpleModal({title,children,onClose}){return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="sheet"><div className="modal-head"><h2>{title}</h2><button className="iconbtn" onClick={onClose}><X size={20}/></button></div><div className="sheetbody">{children}</div></div></div>}
const ANALYSIS_CATEGORY_COLORS=['#9074c6','#d6bce8','#a8d1c5','#f0d69b','#b9c7e3','#e6b3cc','#c7d9bc','#d6c8d6'];
function ExpenseModal({data,onClose,onSave,onDelete,refOpen,setRefOpen,refCat,setRefCat,getGoal,store}){
const [draft,setDraft]=useState({...data,items:data.items||[],subcategory:data.subcategory||'',memo:data.memo||''});
const hasSaved=store.expenses.some(e=>e.id===draft.id);
const update=(k,v)=>setDraft(x=>({...x,[k]:v}));
const subOptions=Object.values(categories[draft.category]||{}).flat();
return <SimpleModal title={hasSaved?'지출 상세·수정':'소비 입력'} onClose={onClose}>
<div className="spread" style={{marginBottom:10}}><span className="muted small">빠른 지출 기록</span><button className="reference-btn" onClick={()=>{setRefOpen(!refOpen);setRefCat(draft.category)}}><BookOpen size={12}/> 참고</button></div>
{refOpen&&<div className="reference"><div className="spread"><b>세부항목 참고표</b><button className="iconbtn" onClick={()=>setRefOpen(false)}><X size={15}/></button></div><select value={refCat} onChange={e=>setRefCat(e.target.value)}>{names.map(c=><option key={c}>{c}</option>)}</select>{['up','down','only'].map(k=>{const list=Object.entries(categories[refCat]).flatMap(([goal,items])=>items.filter(item=>getGoal(refCat,item)===k));return list.length?<div key={k} className="reference-section"><b className={'goal '+k}><Icon type={k} size={14}/>{k==='up'?'늘리기':k==='down'?'줄이기':'기록만 하기'}</b><div className="chips">{list.map(x=><span key={x}>{x}</span>)}</div></div>:null})}<p className="muted small">분류표는 참고용. 소분류를 선택하지 않아도 저장할 수 있어.</p></div>}
<div className="expense-quick-form">
<label className="field">지출 금액<input type="number" inputMode="numeric" placeholder="금액 입력 (원)" value={draft.amount} onChange={e=>update('amount',e.target.value)}/></label>
<label className="field">메모 (선택)<input type="text" value={draft.memo} onChange={e=>update('memo',e.target.value)} placeholder="구매한 물품이나 지출 내용"/></label>
<label className="field">대분류<select value={draft.category} onChange={e=>{const next=e.target.value;setDraft(x=>({...x,category:next,subcategory:''}));setRefCat(next)}}>{names.map(c=><option key={c}>{c}</option>)}</select></label>
<label className="field">소분류 (선택)<select value={draft.subcategory||''} onChange={e=>update('subcategory',e.target.value)}><option value="">선택 안 함</option>{subOptions.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
<label className="field">날짜<input type="date" value={draft.date} onChange={e=>update('date',e.target.value)}/></label>
{hasSaved&&<div className="expense-review-fields">
  <label className="review-field-label">소비 평가</label>
  <ReviewRatingPicker value={draft.reviewRating} onChange={rating=>setDraft(x=>({...x,reviewRating:rating,reviewedAt:rating?new Date().toISOString():null}))} showReset/>
  <label className="field">회고 메모 (선택)<textarea rows={2} value={draft.reviewNote||''} onChange={e=>update('reviewNote',e.target.value)} placeholder="좋았던 점, 아쉬웠던 점을 남겨봐"/></label>
</div>}
{draft.planId&&<p className="muted small">계획 목록에서 연결된 구매야. 저장하면 해당 계획도 구매 완료로 바뀌어.</p>}
<div className="expense-quick-actions"><button className="primary" onClick={()=>onSave({...draft,items:draft.items||[]})}><Check size={16}/> 저장</button>{hasSaved&&<button className="danger" onClick={()=>onDelete(draft.id)}><Trash2 size={15}/> 삭제</button>}</div>
</div>
<style>{`.expense-quick-form .field{margin-bottom:10px;gap:5px}.expense-quick-form .field input,.expense-quick-form .field select{min-height:44px;padding-top:9px;padding-bottom:9px}.expense-quick-actions{display:flex;gap:10px;margin-top:14px}.expense-quick-actions .primary{flex:1;justify-content:center}.expense-quick-actions .danger{flex:0 0 auto;justify-content:center}`}</style>
</SimpleModal>}
function PlanModal({data,onClose,onSave,onDelete,remaining}){const [draft,setDraft]=useState({...data});const update=(k,v)=>setDraft(p=>({...p,[k]:v}));const options=Object.values(categories[draft.category]||{}).flat();const isExisting=Boolean(data.name);return <SimpleModal title={isExisting?'지출 계획 수정':'새 지출 계획'} onClose={onClose}><label className="field">사거나 지출해야 할 것<input value={draft.name} onChange={e=>update('name',e.target.value)} placeholder="예: 운동화, 강의 등록" /></label><label className="field">대분류<select value={draft.category} onChange={e=>setDraft(p=>({...p,category:e.target.value,subcategory:''}))}>{names.map(c=><option key={c}>{c}</option>)}</select></label><label className="field">소분류 (선택)<select value={draft.subcategory||''} onChange={e=>update('subcategory',e.target.value)}><option value="">선택 안 함</option>{options.map(c=><option key={c}>{c}</option>)}</select></label><label className="field">예상 지출 금액<input type="number" inputMode="numeric" value={draft.amount} onChange={e=>update('amount',e.target.value)} placeholder="예상 금액" /></label><label className="field">누가 지출할까?<select value={draft.payer} onChange={e=>update('payer',e.target.value)}>{['나','엄마','아빠','동생','남친','친구'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field">예정일<input type="date" value={draft.date} onChange={e=>update('date',e.target.value)} /></label><label className="field">구매·참고 링크 (선택)<input type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" value={draft.url||''} onChange={e=>update('url',e.target.value)} placeholder="https://example.com/product" /></label><div className="plan-preview"><div className="spread"><span>해당 월 {draft.category} 예산 잔액</span><strong>{won(remaining(draft.category,draft.date))}</strong></div>{draft.payer==='나'?<div className="spread"><span>계획대로 지출하면</span><strong>{won(remaining(draft.category,draft.date)-Number(draft.amount||0))}</strong></div>:<p className="muted small">다른 사람에게 부탁할 예정이라 내 예산에서 차감하지 않아.</p>}</div><button className="primary full" onClick={()=>onSave(draft)}><Check size={16}/> 계획 저장</button>{isExisting&&<><button className="secondary full" onClick={()=>update('status',draft.status==='done'?'planned':'done')}>{draft.status==='done'?'예정으로 변경':'완료 상태로 변경'} (저장 시 반영)</button><button className="danger full" onClick={()=>onDelete(draft.id)}><Trash2 size={15}/> 계획 삭제</button></>}</SimpleModal>}
// Account-scoped durable draft. Never silently replace a changed server version.
function draftDB(userId, value){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('spend-flow-safety',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('drafts');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result;const tx=db.transaction('drafts',value===undefined?'readonly':'readwrite');const store=tx.objectStore('drafts');const q=value===undefined?store.get(userId):store.put(value,userId);let result;q.onsuccess=()=>{result=q.result};tx.oncomplete=()=>{db.close();resolve(result)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('local storage failed'))}};
 });
}
function downloadSpend(data){
 const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download='spend-flow-all-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function validSpend(data){return data&&typeof data==='object'&&Array.isArray(data.expenses)&&Array.isArray(data.fixed)&&data.income&&data.saving&&data.insurance;}
function BackupPanel({userId,current,onRestore,status,close}){
 const [rows,setRows]=useState([]),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
 const refresh=async()=>{setBusy(true);const {data,error}=await supabase.from('spend_flow_backups').select('id,created_at,source_updated_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(50);setRows(data||[]);setMsg(error?error.message:'');setBusy(false)};
 useEffect(()=>{refresh()},[]);
 const restore=async row=>{if(!window.confirm('전체 장르를 이 백업 시점으로 복원할까? 현재 데이터도 먼저 파일로 보관해 줘.'))return;setBusy(true);try{const {data,error}=await supabase.from('spend_flow_backups').select('payload').eq('user_id',userId).eq('id',row.id).single();if(error)throw error;if(!validSpend(data.payload))throw Error('전체 장르 백업 형식 확인 필요');await onRestore(data.payload);close()}catch(e){setMsg(e.message)}finally{setBusy(false)}};
 return <SimpleModal title="전체 장르 백업" onClose={close}><p>SPEND · INCOME · SAVING · INSURANCE</p><p>{status}</p><button className="secondary full" onClick={()=>downloadSpend(current)}>전체 JSON 내보내기 (파일/iCloud)</button><label className="secondary full">전체 JSON 복원<input type="file" accept=".json,application/json" onChange={async e=>{try{const data=JSON.parse(await e.target.files[0].text());if(!validSpend(data))throw Error('전체 장르 백업 파일이 아니야.');if(window.confirm('현재 전체 장르를 이 파일로 교체할까?')){await onRestore(data);close()}}catch(e){setMsg(e.message)}}}/></label><button className="secondary full" disabled={busy} onClick={refresh}>서버 백업 이력 새로고침</button>{msg&&<p role="alert">{msg}</p>}{busy&&<p>확인 중…</p>}{rows.map(row=><div className="card" key={row.id}><span>{new Date(row.created_at).toLocaleString('ko-KR')}</span><button className="secondary" disabled={busy} onClick={()=>restore(row)}>복원</button></div>)}{!busy&&!rows.length&&<p>백업 이력이 없거나 조회할 수 없어.</p>}</SimpleModal>
}
function Authentication(){
  const [session,setSession]=useState(null);
  const [loading,setLoading]=useState(true);
  const [remote,setRemote]=useState(null);
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [mode,setMode]=useState('login');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [status,setStatus]=useState('');
  const saving=React.useRef(Promise.resolve());
  const timer=React.useRef(null);
  const mounted=React.useRef(true);
  const latest=React.useRef(null),pending=React.useRef(null),localQueue=React.useRef(Promise.resolve());
  const [backupOpen,setBackupOpen]=useState(false),[revision,setRevision]=useState(0),[conflict,setConflict]=useState(false);
  const writeDraft=(id,value)=>{const job=localQueue.current.catch(()=>{}).then(()=>draftDB(id,value));localQueue.current=job;return job};
   const serverBaseline=React.useRef(null),saveBlocked=React.useRef(false),accountId=React.useRef(null);
  useEffect(()=>{
    if(!configReady){setLoading(false);return}
    let alive=true;
    supabase.auth.getSession().then(({data,error})=>{if(alive){setSession(data?.session||null);setLoading(false);if(error)setMessage(error.message)}}).catch(error=>{if(alive){setLoading(false);setMessage('로그인 확인 실패: '+error.message)}});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{if(alive){setSession(previous=>previous?.user?.id===next?.user?.id?previous:next)}});
    return ()=>{alive=false;subscription.unsubscribe()};
  },[]);
  useEffect(()=>{
    if(!session?.user?.id){setRemote(null);accountId.current=null;serverBaseline.current=null;saveBlocked.current=false;return}
    let alive=true;
    setRemote(null);latest.current=null;pending.current=null;setConflict(false);accountId.current=session.user.id;serverBaseline.current=null;saveBlocked.current=false;
    setMessage('');
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    supabase.from('spend_flow_data').select('payload').eq('user_id',session.user.id).abortSignal(controller.signal).maybeSingle()
      .then(async ({data,error})=>{if(!alive)return;const id=session.user.id;let local;try{local=await draftDB(id)}catch{}if(!alive)return;
 if(error){if(local?.payload){latest.current=local.payload;pending.current=local.pending?local:null;serverBaseline.current=local.baseline??null;setRemote(normalizeInsuranceData(local.payload));setStatus('오프라인 · 기기 사본');return}setMessage('데이터 불러오기 실패: '+error.message);return}
 const baseline=data?.payload??null;serverBaseline.current=baseline;setMessage('');
 if(local?.pending&&!sameSnapshot(local.payload,baseline)){pending.current=local;latest.current=local.payload;if(!sameSnapshot(local.baseline,baseline)){saveBlocked.current=true;setConflict(true);setStatus('충돌 · 기기 기록 보존')}else setStatus('동기화 대기');setRemote(normalizeInsuranceData(local.payload));return}
 const payload=baseline&&typeof baseline==='object'?normalizeInsuranceData(baseline):{...START};latest.current=payload;setRemote(payload);writeDraft(id,{payload,baseline,pending:false}).catch(()=>setStatus('기기 백업 오류'));
 })
      .catch(error=>{if(alive)setMessage(controller.signal.aborted?'서버 응답이 지연되고 있어. 다시 불러오기를 눌러줘.':'데이터 불러오기 실패: '+error.message)})
      .finally(()=>clearTimeout(timeout));
    return ()=>{alive=false;clearTimeout(timeout);controller.abort()};
  },[session?.user?.id]);
  const flush=React.useCallback(()=>{
    const id=session?.user?.id;if(!id||saveBlocked.current)return Promise.resolve(false);
    const job=saving.current.catch(()=>{}).then(async()=>{
      const draft=pending.current;if(!draft||accountId.current!==id)return true;
      const {data:row,error:readError}=await supabase.from('spend_flow_data').select('payload,updated_at').eq('user_id',id).maybeSingle();if(readError)throw readError;
      if(accountId.current!==id)return false;
      if(!sameSnapshot(row?.payload??null,serverBaseline.current)){
        saveBlocked.current=true;setConflict(true);setStatus('충돌 · 기기 기록 보존');return false;
      }
      const record={user_id:id,payload:draft.payload,updated_at:new Date().toISOString()};
      const result=row?await supabase.from('spend_flow_data').update(record).eq('user_id',id).eq('updated_at',row.updated_at).select('user_id').maybeSingle():await supabase.from('spend_flow_data').insert(record).select('user_id').single();
      if(result.error)throw result.error;if(!result.data){saveBlocked.current=true;setConflict(true);setStatus('충돌 · 기기 기록 보존');return false}
      serverBaseline.current=draft.payload;
      if(pending.current===draft){pending.current=null;try{await writeDraft(id,{payload:draft.payload,baseline:draft.payload,pending:false});setStatus('저장됨 ✓ · 서버/기기')}catch{setStatus('서버 저장됨 · 기기 백업 오류')}}
      else if(pending.current){pending.current.baseline=draft.payload;await writeDraft(id,pending.current)}
      return true;
    }).catch(()=>{setStatus('동기화 대기 · 다시 시도');return false});saving.current=job;return job;
  },[session?.user?.id]);
  const persist=React.useCallback((payload)=>{
    const id=session?.user?.id;if(!id)return;
    latest.current=payload;
    const draft={payload,baseline:serverBaseline.current,pending:true};pending.current=draft;
    setStatus(saveBlocked.current?'충돌 · 기기 저장 중':'기기 저장 중…');
    writeDraft(id,draft).then(()=>{if(pending.current===draft)setStatus(saveBlocked.current?'충돌 · 기기 기록 보존':'동기화 대기')}).catch(()=>setStatus('기기 백업 오류 · 서버 저장 시도'));
    clearTimeout(timer.current);timer.current=setTimeout(flush,500);
  },[session?.user?.id,flush]);
  useEffect(()=>{if(!session?.user?.id||!remote)return;const retry=()=>{if(pending.current&&!saveBlocked.current)flush()};retry();window.addEventListener('online',retry);const t=setInterval(retry,15000);return()=>{window.removeEventListener('online',retry);clearInterval(t);clearTimeout(timer.current)}},[session?.user?.id,remote,flush]);
  const restore=async data=>{if(saveBlocked.current)throw Error('충돌 기록을 먼저 파일로 내보낸 후 새로고침하고 복원해 줘.');const payload={...START,...normalizeInsuranceData(data)};persist(payload);setRemote(payload);setRevision(x=>x+1);await localQueue.current;await flush()};
  const submit=async(e)=>{
    e.preventDefault();setBusy(true);setMessage('');
    const action=mode==='signup'?supabase.auth.signUp({email:email.trim(),password}):supabase.auth.signInWithPassword({email:email.trim(),password});
    const {data,error}=await action;
    if(error)setMessage(error.message);
    else if(mode==='signup'&&!data.session)setMessage('가입 확인 이메일을 보냈어. 메일에서 인증한 다음 로그인해줘.');
    setBusy(false);
  };
  if(!configReady)return <div className="auth-scene"><div className="auth-panel"><h1>Spend Flow</h1><p>Supabase 환경 변수 설정이 필요해.</p><p className="muted small">Cloudflare Pages의 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY를 설정한 후 다시 배포해줘.</p></div></div>;
  if(loading)return <div className="auth-scene"><div className="auth-panel">로그인 상태 확인 중…</div></div>;
  if(!session)return <div className="auth-scene"><div className="auth-panel"><div className="auth-logo">♡</div><h1>Spend Flow</h1><p>기록은 간단하게, 소비는 나답게.</p><div className="auth-tabs"><button className={mode==='login'?'selected':''} onClick={()=>setMode('login')}>로그인</button><button className={mode==='signup'?'selected':''} onClick={()=>setMode('signup')}>회원가입</button></div><form onSubmit={submit}><label className="field">이메일<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="example@email.com"/></label><label className="field">비밀번호<input type="password" minLength={6} required autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="6자 이상"/></label><button className="primary full" disabled={busy}>{busy?'처리 중…':mode==='signup'?'회원가입':'로그인'}</button></form>{message&&<p className="auth-message" role="status">{message}</p>}<p className="muted small">로그인한 사용자만 본인 데이터를 볼 수 있어.</p></div></div>;
  if(!remote)return <div className="auth-scene"><div className="auth-panel"><h1>Spend Flow</h1><p>{message||'내 소비 기록을 불러오는 중…'}</p>{message&&<button className="secondary full" onClick={()=>location.reload()}>다시 불러오기</button>}</div></div>;
  return <><App key={session.user.id+':'+revision} initialStore={remote} onPersist={persist} onLogout={async()=>{clearTimeout(timer.current);await localQueue.current.catch(()=>{});if(pending.current){await flush();if(pending.current){alert('동기화되지 않은 기록이 있어. 전체 백업 파일을 먼저 내보내 줘.');return}}await supabase.auth.signOut()}} accountEmail={session.user.email}/><div className="sync-status" aria-live="polite"><button type="button" onClick={()=>setBackupOpen(true)} style={{border:0,background:'transparent',color:'inherit',font:'inherit',padding:'4px'}}>백업 · {status||'연결됨'}</button></div>{conflict&&<div role="alert" style={{position:'fixed',top:0,left:0,right:0,zIndex:9999,background:'#fff3cd',padding:12,color:'#482d15'}}>다른 기기 변경 감지. 자동 덮어쓰기 중단. <button onClick={()=>downloadSpend(latest.current)}>기기 기록 내보내기</button><button onClick={async()=>{if(!window.confirm('기기 기록 파일을 저장했어? 서버 버전을 불러오면 기기 대기 기록이 교체돼.'))return;try{await writeDraft(session.user.id,{payload:latest.current,baseline:serverBaseline.current,pending:false});location.reload()}catch(e){alert(e.message)}}}>서버 버전 불러오기</button></div>}{backupOpen&&<BackupPanel userId={session.user.id} current={latest.current||remote} status={status} onRestore={restore} close={()=>setBackupOpen(false)}/>}</>;
}
createRoot(document.getElementById('root')).render(<Authentication/>);


import './mobile-readability.css';
