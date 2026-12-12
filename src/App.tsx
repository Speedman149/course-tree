import {createPortal} from 'react-dom';
import {useTaskLayer,useTaskWorkspaceBlocked} from './lib/task-layers';
import {AcademicUndoContext} from './components/TaskUndo';
import GraphLegend from './components/GraphLegend';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Background, BackgroundVariant, MarkerType, ReactFlow, useReactFlow, useViewport, type Edge } from '@xyflow/react';
import { ArrowDownLeft, ArrowLeft, ArrowRight, Check, ChevronLeft, CircleHelp, Database, ExternalLink, Focus, GitBranch, Layers, Menu, Minus, Move, Plus, RotateCcw, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import MobileCourseSearch from './components/MobileCourseSearch';
const DegreePlanner = lazy(()=>import('./components/DegreePlanner'));
const AcademicConflictDialog=lazy(()=>import('./components/AcademicConflictDialog'));
const AcademicCourseEditor = lazy(()=>import('./components/AcademicCourseEditor'));
const FeedbackPage = lazy(() => import('./components/FeedbackPage'));
const FilterPanel = lazy(() => import('./components/FilterPanel'));
const CheeseforkImport = lazy(() => import('./components/CheeseforkImport'));
const TranscriptImport = lazy(() => import('./components/TranscriptImport'));
const MandatoryImport = lazy(() => import('./components/MandatoryImport'));
import {applyTranscriptSelection, type TranscriptChoice} from './lib/transcript';
import type {ImportDestination, ImportOutcome} from './lib/cheesefork';
import ImportLoading from './components/ImportLoading';
import { createCourseVisibility, getCatalogRoles, getFacultyOptions } from './lib/filters';
import CourseNode, { ExplorerContext, type CourseFlowNode } from './components/CourseNode';
import { buildDependents, buildGraph, collectRequirements, forwardConnectionId, graphRoots, resolveCourseId } from './lib/graph';
import { manualPathSources, collapsibleFrontier, explorationReducer, initialExploration } from './lib/exploration';
import { layoutCourseGraph, COURSE_WIDTH as WIDTH, COURSE_HEIGHT as HEIGHT } from './lib/layout';
import type { Course, CourseDataset, CatalogDataset } from './types';
import { useProgress } from './lib/use-progress';
import {importAcademicTranscript} from './lib/academic-transcript';
import {useAcademic} from './lib/use-academic';
import {academicBadgeEntries,academicBadges,fulfilledCourseIds,newId} from './lib/academic';
import { appRoute, navigateApp, upgradeLegacyRoute } from './lib/navigation';
import {updatePageMetadata} from './lib/seo';
import { feedbackPageURL, feedbackHistoryOrigin, validCourseNumber, type FeedbackOrigin } from './lib/feedback';
import type { Progress } from './lib/progress';
import { courseAppearance, MARKED_COURSE_COLOR } from './lib/faculty-colors';
import ForwardBranchEdge from './components/ForwardBranchEdge';
import SiteFooter, { AboutPage } from './components/SiteFooter';
import {loadCourses,loadCatalogs,courseSnapshot} from './lib/course-data-store';
import { officialSourceURL } from './lib/urls';
import { evaluatePrerequisites } from './lib/prerequisite-satisfaction';
import HelpGuide from './components/HelpGuide';
import MobileToolsDrawer from './components/MobileToolsDrawer';
import PrerequisiteHighlightToggle from './components/PrerequisiteHighlightToggle';
import {useMobileLayout} from './lib/use-mobile-layout';
import {emptyMarkedCourses, setCourseMarked, setMarkedQuantity} from './lib/marked-courses';
import {markedQuantity} from './lib/repeatable-courses';
import AppHeader from './components/AppHeader';
import MobileMore from './components/MobileMore';
import {plannerCommand} from './lib/planner-commands';
import {useTaskNavigation} from './lib/mobile-task-navigation';
import {restoreTaskFocus} from './lib/task-focus';
import AddedCoursesSummary from './components/AddedCoursesSummary';
import {ExplorerMapHeading, ExplorerIntro, ExplorerInstructions, ExplorerLoadingContent, StaticPublicPage} from './components/PublicContent';

const nodeTypes = { course: CourseNode };
const edgeTypes = { branch: ForwardBranchEdge };

export default function App() {
  const [plannerCourseRequest,setPlannerCourseRequest]=useState<{courseId:string;sequence:number}|null>(null);
  const [academicEditor,setAcademicEditor]=useState<{courseId:string;entryId?:string}|null>(null);
  const [dataset, setDataset] = useState<CourseDataset | null>(null);
  const [catalogs, setCatalogs] = useState<CatalogDataset | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogId, setCatalogId] = useState('');
  const [catalogYear, setCatalogYear] = useState('');
  const [catalogFaculty, setCatalogFaculty] = useState('');
  const [filterTab, setFilterTab] = useState<'faculty' | 'catalog'>('faculty');
  const [searchAll, setSearchAll] = useState(false);
  const [markings, setMarkings] = useState(emptyMarkedCourses);
  const {ids: markedCourseIds, quantities: markedCourseQuantities} = markings;
  const [highlightSatisfiedPrerequisites, setHighlightSatisfiedPrerequisites] = useState(false);
  const [viewportState, setViewportState] = useState<Progress['viewport']>(null);
  const pendingViewport = useRef<Progress['viewport'] | undefined>(undefined);
  const [route, setRoute] = useState(() => appRoute(window.location));
  const [linkedCourse, setLinkedCourse] = useState(()=>new URLSearchParams(window.location.search).get('course'));
  const handledLink = useRef(linkedCourse);
  useEffect(() => {updatePageMetadata(route,__INDEXABLE_BUILD__ && window.location.hostname === 'branchquest.app');},[route]);
  const [feedbackOrigin, setFeedbackOrigin] = useState<FeedbackOrigin | null>(() => feedbackHistoryOrigin(window.history.state));
  const initialPage = useRef(feedbackPageURL(window.location.href));
  const requestedReportCourse = new URLSearchParams(window.location.search).get('courseId') ?? '';
  const [facultySelection, setFacultySelection] = useState<Set<string> | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  const [loadError, setLoadError] = useState(false);
  const [exploration, dispatch] = useReducer(explorationReducer, undefined, () => initialExploration());
  const { addedCourseIds, expandedForward, autoExpandedCourseIds, revealedForwardConnections, expandedBackward, hiddenForwardConnections, automaticConnections } = exploration;
  const graphAnchors = useMemo(() => graphRoots(addedCourseIds), [addedCourseIds]);
  const addedIds = useMemo(() => new Set(addedCourseIds), [addedCourseIds]);
  const layoutAnchor = useRef<{ id: string; position: { x: number; y: number }; viewport: { x: number; y: number; zoom: number } } | null>(null);
  const [modal, setModal] = useState<'help' | 'data' | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [transcriptOpen,setTranscriptOpen]=useState(false),[mandatoryOpen,setMandatoryOpen]=useState(false);
  const closeTranscript=useCallback(()=>setTranscriptOpen(false),[]);
  const closeMandatory=useCallback(()=>setMandatoryOpen(false),[]);
  const importReturnFocus = useRef<HTMLElement | null>(null);
  const closeImport = useCallback(() => setImportOpen(false), []);
  const mobile = useMobileLayout();
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [moreOpen,setMoreOpen]=useState(false),[catalogExpanded,setCatalogExpanded]=useState(false);
  useTaskNavigation(!!modal,()=>setModal(null));
  const modalLayer=useRef<HTMLDivElement>(null),{covered:modalCovered,style:modalStyle}=useTaskLayer(modalLayer,!!modal),workspaceBlocked=useTaskWorkspaceBlocked();
  const [legendOpen,setLegendOpen]=useState(false);
  const mobileToolsTrigger = useRef<HTMLButtonElement>(null);
  const filtersTrigger = useRef<HTMLButtonElement>(null);
  const closeMobileTools = useCallback(() => setMobileToolsOpen(false), []);
  const openImport = useCallback(() => {
    importReturnFocus.current = document.activeElement as HTMLElement | null;
    setImportOpen(true);
  }, []);
  const openTranscript=useCallback(()=>{importReturnFocus.current=document.activeElement as HTMLElement|null;setTranscriptOpen(true);},[]);
  useEffect(() => {if (route !== 'tree'&&route!=='planner'){setImportOpen(false);setTranscriptOpen(false);setMandatoryOpen(false);}}, [route]);
  useEffect(() => {if (!mobile || route !== 'tree') setMobileToolsOpen(false);}, [mobile, route]);
  const [recent, setRecent] = useState<string[]>([]);
  const [fitRequested, setFitRequested] = useState(0);
  const [graphViewVersion, setGraphViewVersion] = useState(0);
  const [branchFocus, setBranchFocus] = useState<{ id: string; direction: 'forward' | 'backward'; courseId?: string; version: number } | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ courseId: string; sequence: number } | null>(null);
  const consumedFocus = useRef(0);
  const nextFocusSequence = useRef(0);
  const [focusedCourseId, setFocusedCourseId] = useState<string | null>(null);
  const { fitView, zoomIn, zoomOut, setCenter, setViewport, getViewport } = useReactFlow<CourseFlowNode>();
  const { zoom } = useViewport();

  useEffect(()=>{let active=true;void loadCourses().then(data=>{if(active)setDataset(data);}).catch(()=>{if(active)setLoadError(true);});return()=>{active=false;};},[]);
  useEffect(()=>{let active=true;void loadCatalogs().then(data=>{if(active)setCatalogs(data);}).catch(()=>{if(active)setCatalogError(true);});return()=>{active=false;};},[]);
  const snapshot=useMemo(()=>dataset?courseSnapshot(dataset,catalogs):null,[dataset,catalogs]);
  const courses=useMemo(()=>snapshot?.courses??[],[snapshot]);
  const facultyOptions = useMemo(() => getFacultyOptions(courses), [courses]);
  const selectedFaculties = useMemo(() => facultySelection ?? new Set(facultyOptions.map(faculty => faculty.id)), [facultySelection, facultyOptions]);
  const activeCatalog = useMemo(() => catalogs?.programs.find(program => program.id === catalogId) ?? null, [catalogs, catalogId]);
  const isVisible = useMemo(() => createCourseVisibility(courses, selectedFaculties, activeCatalog), [courses, selectedFaculties, activeCatalog]);
  const filteredCourses = useMemo(() => courses.filter(course => isVisible(course.id)), [courses, isVisible]);
  const hasFilters = selectedFaculties.size !== facultyOptions.length || !!activeCatalog;
  const index = useMemo(() => snapshot?.index??new Map(), [snapshot]);
  const academic=useAcademic(index);
  const academicStatuses=useMemo(()=>academicBadges(academic.state,index),[academic.state,index]);
  const filteredIds=useMemo(()=>new Set(filteredCourses.map(c=>c.id)),[filteredCourses]);
  const dependents = useMemo(() => buildDependents(courses), [courses]);
  const academicFulfilled=useMemo(()=>fulfilledCourseIds(academic.state,index),[academic.state,index]);
  const prerequisiteSatisfaction = useMemo(() => {const fulfilled=new Set([...markedCourseIds,...academicFulfilled]);return new Map(courses.map(course => [course.id, evaluatePrerequisites(course, fulfilled)]));}, [courses, markedCourseIds,academicFulfilled]);
  const knownCourseIds = useMemo(() => new Set([...index.keys(), ...dependents.keys()]), [index, dependents]);
  const progress = useMemo<Progress>(() => ({
    globalLayers: exploration.globalLayers, addedCourseIds, expandedForward: [...expandedForward].sort(), autoExpandedCourseIds: [...autoExpandedCourseIds].sort(), revealedForwardConnections: [...revealedForwardConnections].sort(), hiddenForwardConnections: [...hiddenForwardConnections].sort(),
    expandedBackward: [...expandedBackward].map(([id, ids]) => [id, [...ids].sort()]), automaticConnections,
    facultyIds: facultySelection ? [...facultySelection].sort() : null, catalogId, catalogYear, catalogFaculty, filterTab, searchAll,
    markedCourseIds: [...markedCourseIds], markedCourseQuantities, highlightSatisfiedPrerequisites, recent, viewport: viewportState,
  }), [exploration.globalLayers, addedCourseIds, expandedForward, autoExpandedCourseIds, revealedForwardConnections, hiddenForwardConnections, expandedBackward, automaticConnections, facultySelection, catalogId, catalogYear, catalogFaculty, filterTab, searchAll, markedCourseIds, markedCourseQuantities, highlightSatisfiedPrerequisites, recent, viewportState]);
  const restoreProgress = useCallback((saved: Progress, requestedCourseId?: string) => {
    // Cross-tab removals must also clear a stale course link, so reload cannot resurrect an empty board.
    const url=new URL(window.location.href),raw=url.searchParams.get('course');
    if(raw&&!saved.addedCourseIds.includes(resolveCourseId(raw,index)??raw)){
      url.searchParams.delete('course');window.history.replaceState(window.history.state,'',url);
      handledLink.current=null;setLinkedCourse(null);
    }
    layoutAnchor.current = null;
    dispatch({ type: 'restore', saved });
    setFacultySelection(saved.facultyIds === null ? null : new Set(saved.facultyIds));
    setCatalogId(saved.catalogId); setCatalogYear(saved.catalogYear); setCatalogFaculty(saved.catalogFaculty);
    setFilterTab(saved.filterTab); setSearchAll(saved.searchAll);
    setMarkings({ids: new Set(saved.markedCourseIds), quantities: saved.markedCourseQuantities}); setRecent(saved.recent);
    setHighlightSatisfiedPrerequisites(saved.highlightSatisfiedPrerequisites);
    setViewportState(saved.viewport); pendingViewport.current = saved.viewport;
    setBranchFocus(null); setFocusedCourseId(null);
    if(requestedCourseId){nextFocusSequence.current+=1;setFocusRequest({courseId:requestedCourseId,sequence:nextFocusSequence.current});pendingViewport.current=undefined;}else setFocusRequest(null);
    setGraphViewVersion(version => version + 1);
  }, [index]);
  const progressDatabase = useMemo(() => ({
    courses: index, facultyIds: new Set(facultyOptions.map(faculty => faculty.id)), programs: catalogs?.programs ?? null,
    years: catalogs?.meta.years ?? [], defaultYear: catalogs?.meta.defaultYear ?? '2025-2026',
    defaultRoot: dataset?.courses.find(course => course.id === '02340114')?.id ?? dataset?.courses[0]?.id ?? '02340114',
  }), [index, facultyOptions, catalogs, dataset]);
  const { ready: progressReady, storageAvailable, clearSaved } = useProgress(progress, progressDatabase, !!dataset, !!catalogs || catalogError, restoreProgress);
  const toggleMarked = useCallback((courseId: string) => {
    const removing = markedCourseIds.has(courseId);
    const quantity = markedQuantity(index.get(courseId), markedCourseQuantities);
    if (removing && quantity > 1 && !window.confirm(`להסיר את הסימון של ${courseId} ואת כל ${quantity} המופעים שנספרו?`)) return false;
    setMarkings(previous => setCourseMarked(previous, courseId, !removing));
    return true;
  }, [markedCourseIds, markedCourseQuantities, index]);
  const changeMarkedQuantity = useCallback((courseId: string, quantity: number) => {
    setMarkings(previous => setMarkedQuantity(previous, index.get(courseId), quantity));
  }, [index]);
  useLayoutEffect(() => {
    const navigate = () => {
      upgradeLegacyRoute();
      const next = appRoute(window.location);
      if (next === 'tree') pendingViewport.current = viewportState;
      setFeedbackOrigin(next === 'feedback' ? feedbackHistoryOrigin(window.history.state) : null);
      setRoute(next);
      setLinkedCourse(new URLSearchParams(window.location.search).get('course'));
    };
    window.addEventListener('hashchange', navigate); window.addEventListener('popstate', navigate);
    // Reconcile startup without treating viewport updates as another navigation/viewport restore.
    const current=appRoute(window.location);
    setRoute(current);setLinkedCourse(new URLSearchParams(window.location.search).get('course'));
    setFeedbackOrigin(current==='feedback'?feedbackHistoryOrigin(window.history.state):null);
    return () => { window.removeEventListener('hashchange', navigate); window.removeEventListener('popstate', navigate); };
  }, [viewportState]);

  const soleCourseId = addedCourseIds.length===1 ? addedCourseIds[0] : '';
  const successors = dependents.get(soleCourseId) ?? [];
  const graph = useMemo(() => buildGraph(graphAnchors, index, dependents, expandedForward, expandedBackward, isVisible, hiddenForwardConnections, automaticConnections, revealedForwardConnections, addedIds, autoExpandedCourseIds),
    [graphAnchors, addedIds, index, dependents, expandedForward, autoExpandedCourseIds, expandedBackward, isVisible, hiddenForwardConnections, automaticConnections, revealedForwardConnections]);
  const reductionFrontier=useMemo(()=>collapsibleFrontier(exploration,graph),[exploration,graph]);
  const canReduceLayer=exploration.globalLayers.length>0||reductionFrontier.length>0;
  const reduceLayer=()=>dispatch({type:'reduceVisible',courseIds:reductionFrontier});
  const visibleCourseIds = useMemo(() => new Set(graph.nodes.map(node => node.id)), [graph]);
  const forwardEdges = useMemo(() => graph.edges.filter(edge => edge.directions.includes('forward')), [graph]);
  const activeForwardConnections = useMemo(() => new Set(forwardEdges.map(edge => forwardConnectionId(edge.source, edge.target, edge.relation))), [forwardEdges]);
  const effectiveForward = useMemo(() => new Set(forwardEdges.map(edge => edge.source)), [forwardEdges]);
  const effectiveBackward = useMemo(() => {
    const selected = new Map([...expandedBackward].map(([id, ids]) => [id, new Set(ids)]));
    for (const edge of graph.edges) {
      if (!edge.directions.includes('backward')) continue;
      const ids = selected.get(edge.target) ?? new Set<string>();
      ids.add(edge.source); selected.set(edge.target, ids);
    }
    return selected;
  }, [expandedBackward, graph]);
  const addContext = useMemo(() => ({ courses: index, dependents, visibleCourseIds, isVisible }), [index, dependents, visibleCourseIds, isVisible]);
  // Added status and personal markings do not change geometry. Reuse layout for unchanged topology.
  const topology = useMemo(() => graph.nodes.map(node => node.id).sort().join(',') + '|' + graph.edges.map(edge => edge.id).sort().join(','), [graph]);
  // Adding/removing an already visible course changes styling, not geometry.
  const positions = useMemo(() => layoutCourseGraph(graph, graphAnchors), [topology]);
  const nodes: CourseFlowNode[] = useMemo(() => graph.nodes.map(node => ({
    id: node.id, type: 'course', position: positions.get(node.id)!, data: { graphNode: node },
    draggable: false, zIndex: node.added ? 2 : 1,
  })), [graph, positions]);
  const edges: Edge[] = useMemo(() => {
    const parallel = new Map<string, number>();
    for (const edge of graph.edges) {
      const key = edge.source + '>' + edge.target;
      parallel.set(key, (parallel.get(key) ?? 0) + 1);
    }
    return graph.edges.map(edge => ({
      ...edge, type: 'branch',
      data: {
        connectionId: forwardConnectionId(edge.source, edge.target, edge.relation), parentInstanceId: edge.source,
        childCourseId: edge.target, parentCourseId: edge.source, forward: edge.directions.includes('forward'),
        parallelOffset: parallel.get(edge.source + '>' + edge.target)! > 1 ? (edge.relation === 'strong' ? -14 : 14) : 0,
      },
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: edge.direction === 'backward' ? 'var(--graph-edge-backward)' : 'var(--graph-edge-forward)' },
      style: { stroke: edge.direction === 'backward' ? 'var(--graph-edge-backward)' : 'var(--graph-edge-forward)', strokeWidth: 1.6, strokeDasharray: edge.direction === 'backward' ? '5 5' : undefined },
    }));
  }, [graph]);

  useLayoutEffect(() => {
    const anchor = layoutAnchor.current;
    if (!anchor) return;
    layoutAnchor.current = null;
    const next = positions.get(anchor.id);
    if (next) void setViewport({ ...anchor.viewport, x: anchor.viewport.x + (anchor.position.x - next.x) * anchor.viewport.zoom, y: anchor.viewport.y + (anchor.position.y - next.y) * anchor.viewport.zoom }, { duration: 0 });
  }, [positions, graph, setViewport]);
  const rememberBranchAnchor = useCallback((id: string) => {
    const position = positions.get(id);
    if (position) layoutAnchor.current = { id, position, viewport: getViewport() };
    setBranchFocus(null);
  }, [positions, getViewport]);
  const hideForwardConnection = useCallback((connectionId: string, parentId: string) => {
    rememberBranchAnchor(parentId);
    dispatch({ type: 'hideConnection', connectionId });
  }, [rememberBranchAnchor]);
  const restoreForwardConnection = useCallback((connectionId: string, parentId: string) => {
    rememberBranchAnchor(parentId); dispatch({ type: 'restoreConnection', connectionId, preserveGlobalSources: manualPathSources(graph,addedCourseIds,parentId) });
  }, [rememberBranchAnchor,graph,addedCourseIds]);
  const revealAllForwardConnections = useCallback((parentId: string) => {
    const connectionIds = (dependents.get(parentId) ?? []).filter(child => isVisible(child.courseId))
      .map(child => forwardConnectionId(parentId, child.courseId, child.relation))
      .filter(id => !activeForwardConnections.has(id));
    rememberBranchAnchor(parentId);
    dispatch({ type: 'revealConnections', connectionIds, preserveGlobalSources: manualPathSources(graph,addedCourseIds,parentId) });
  }, [dependents, isVisible, activeForwardConnections, rememberBranchAnchor,graph,addedCourseIds]);
  const focusCourse = useCallback((courseId: string) => {
    nextFocusSequence.current += 1;
    setFocusRequest({ courseId, sequence: nextFocusSequence.current });
  }, []);
  useEffect(() => {
    if (exploration.focusRequest) focusCourse(exploration.focusRequest.courseId);
  }, [exploration.focusRequest, focusCourse]);
  useEffect(() => {
    if (!focusRequest || consumedFocus.current === focusRequest.sequence || route !== 'tree') return;
    const position = positions.get(focusRequest.courseId);
    if (!position) return;
    const frame = requestAnimationFrame(() => {
      consumedFocus.current = focusRequest.sequence;
      void setCenter(position.x + WIDTH / 2, position.y + HEIGHT / 2, { zoom: getViewport().zoom, duration: 350 });
      setFocusedCourseId(focusRequest.courseId);
    });
    return () => cancelAnimationFrame(frame);
  }, [focusRequest, positions, route, setCenter, getViewport]);
  useEffect(() => {
    if (!focusedCourseId) return;
    const timer = setTimeout(() => setFocusedCourseId(null), 1800);
    return () => clearTimeout(timer);
  }, [focusedCourseId, focusRequest?.sequence]);
  useEffect(() => {
    if (!dataset || !progressReady || route !== 'tree') return;
    if (pendingViewport.current) {
      const saved = pendingViewport.current; pendingViewport.current = undefined;
      requestAnimationFrame(() => setViewport(saved, { duration: 0 })); return;
    }
    pendingViewport.current = undefined;
    if(focusRequest&&consumedFocus.current!==focusRequest.sequence)return;
    const frame = requestAnimationFrame(() => {
      const position = positions.get(soleCourseId);
      const container = document.querySelector('.graph-canvas')?.getBoundingClientRect();
      if (position && container) void setCenter(position.x + WIDTH / 2 - container.width * 0.23, position.y + HEIGHT / 2,
        { zoom: container.width < 600 ? 0.75 : 0.9, duration: 450 });
      else if(addedCourseIds.length)void fitView({padding:.18,maxZoom:.9,duration:450});
    });
    return () => cancelAnimationFrame(frame);
  }, [dataset, graphViewVersion, isVisible, progressReady, route]);
  useEffect(() => {
    if (!branchFocus) return;
    const relevant = new Set([branchFocus.id]);
    for (const edge of graph.edges) {
      if (branchFocus.direction === 'forward' && edge.source === branchFocus.id) relevant.add(edge.target);
      if (branchFocus.direction === 'backward' && edge.target === branchFocus.id && (!branchFocus.courseId || edge.source === branchFocus.courseId)) relevant.add(edge.source);
    }
    const frame = requestAnimationFrame(() => fitView({ nodes: [...relevant].map(id => ({ id })), padding: 0.25, minZoom: 0.25, maxZoom: 0.95, duration: 400 }));
    return () => cancelAnimationFrame(frame);
  }, [branchFocus, fitView]);
  useEffect(() => {
    if (fitRequested) requestAnimationFrame(() => fitView({ padding: 0.18, maxZoom: 1, duration: 450 }));
  }, [fitRequested, fitView]);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setModal(null); };
    const frame = requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.modal-close')?.focus());
    document.addEventListener('keydown', escape);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('keydown', escape); restoreTaskFocus(previous); };
  }, [modal]);
  useEffect(() => {
    if (!exploration.treeMessage) return;
    const timer = setTimeout(() => dispatch({ type: 'clearMessage' }), 5000);
    return () => clearTimeout(timer);
  }, [exploration.treeMessage]);

  const clearCourseLink = useCallback((removedId?:string)=>{
    const url=new URL(window.location.href),linked=resolveCourseId(url.searchParams.get('course')??'',index);
    if(removedId&&url.searchParams.get('course')!==removedId&&linked!==removedId)return;
    url.searchParams.delete('course');window.history.replaceState(window.history.state,'',url);
    handledLink.current=null;setLinkedCourse(null);
  },[index]);
  const rememberAdditionAnchor = useCallback((removedId?: string) => {
    const view=getViewport(),bounds=document.querySelector('.graph-canvas')?.getBoundingClientRect();
    if(bounds){
      const cx=(bounds.width/2-view.x)/view.zoom,cy=(bounds.height/2-view.y)/view.zoom;
      const anchor=[...positions].filter(([courseId])=>courseId!==removedId).sort(([,a],[,b])=>
        (a.x+WIDTH/2-cx)**2+(a.y+HEIGHT/2-cy)**2-(b.x+WIDTH/2-cx)**2-(b.y+HEIGHT/2-cy)**2)[0];
      if(anchor)rememberBranchAnchor(anchor[0]);
    }
  }, [positions,getViewport,rememberBranchAnchor]);
  const setCourseAdded = useCallback((id: string, added: boolean) => {
    if (!knownCourseIds.has(id)) return;
    if(added)pendingViewport.current=undefined;
    rememberAdditionAnchor(added ? undefined : id);
    if(!added){clearCourseLink(id);if(focusedCourseId===id)setFocusedCourseId(null);}
    dispatch({ type: added ? 'addCourse' : 'removeCourse', courseId: id, context: addContext });
  }, [knownCourseIds,rememberAdditionAnchor,addContext,clearCourseLink,focusedCourseId]);
  const importCourses = useCallback((ids: readonly string[], destination: ImportDestination): ImportOutcome => {
    const valid = [...new Set(ids)].filter(id => index.has(id));
    const add = destination === 'tree' || destination === 'both', mark = destination === 'marked' || destination === 'both';
    const additions = add ? valid.filter(id => !addedIds.has(id)) : [];
    const marks = mark ? valid.filter(id => !markedCourseIds.has(id)) : [];
    if (additions.length) {
      pendingViewport.current = undefined; rememberAdditionAnchor();
      dispatch({type: 'addCourses', courseIds: additions, context: addContext});
    }
    if (marks.length) setMarkings(previous => valid.reduce((state, id) => setCourseMarked(state, id, true), previous));
    return {added: additions.length, marked: marks.length,
      unchanged: valid.filter(id => (!add || addedIds.has(id)) && (!mark || markedCourseIds.has(id))).length};
  }, [index, addedIds, markedCourseIds, addContext, rememberAdditionAnchor]);
  const confirmTranscript=useCallback((choices:TranscriptChoice[],selected:ReadonlySet<string>)=>{const outcome=applyTranscriptSelection(markings,choices,selected,index);setMarkings(outcome.state);return {added:outcome.added,updated:outcome.updated};},[markings,index]);
  const addMandatory=(ids:string[])=>{pendingViewport.current=undefined;rememberAdditionAnchor();dispatch({type:'addCourses',courseIds:ids,context:addContext,compact:true});setFitRequested(n=>n+1);};
  const addCourse = useCallback((course:Course|string)=>{
    const id=typeof course==='string'?course:course.id;
    if(!knownCourseIds.has(id))return;
    setRecent(previous=>[id,...previous.filter(previousId=>previousId!==id)].slice(0,4));
    setCourseAdded(id,true);
  },[knownCourseIds,setCourseAdded]);
  const editPlannerCourse=useCallback((courseId:string,entryId?:string)=>setAcademicEditor({courseId,entryId}),[]);
  const showPlannerCourseInTree=useCallback((id:string)=>{addCourse(id);nextFocusSequence.current+=1;setFocusRequest({courseId:id,sequence:nextFocusSequence.current});navigateApp('/?course='+encodeURIComponent(id));},[addCourse]);
  useEffect(()=>{
    if(!progressReady||route!=='tree'||linkedCourse===handledLink.current)return;
    handledLink.current=linkedCourse;
    const id=resolveCourseId(linkedCourse??'',index);if(id)addCourse(id);
  },[linkedCourse,progressReady,route,index,addCourse]);
  const clearAddedCourses=()=>{
    if(!addedCourseIds.length||!window.confirm('להסיר את כל הקורסים שהוספתם מהעץ? הסימונים האישיים והמסננים יישמרו.'))return;
    clearCourseLink();layoutAnchor.current=null;pendingViewport.current=undefined;
    setBranchFocus(null);setFocusRequest(null);setFocusedCourseId(null);dispatch({type:'clearAdded'});
  };
  const contextCourseId = focusedCourseId ?? (linkedCourse ? resolveCourseId(linkedCourse,index) ?? undefined : undefined);
  const contextCourse = contextCourseId ? index.get(contextCourseId) : undefined;
  const locateAddedCourse = useCallback((id: string) => dispatch({ type: 'locateAdded', courseId: id, context: addContext }), [addContext]);
  const toggleForward = useCallback((id: string) => {
    rememberBranchAnchor(id);
    const children = (dependents.get(id) ?? []).filter(child => isVisible(child.courseId));
    const opening = !effectiveForward.has(id);
    dispatch({ type: 'toggleForward', courseId: id, children, active: !opening, preserveGlobalSources: opening?manualPathSources(graph,addedCourseIds,id):[] });
    if (opening && children.some(child => !visibleCourseIds.has(child.courseId))) setBranchFocus(previous => ({ id, direction: 'forward', version: (previous?.version ?? 0) + 1 }));
  }, [rememberBranchAnchor, dependents, isVisible, effectiveForward, visibleCourseIds,graph,addedCourseIds]);
  const toggleBackward = useCallback((parentId: string, courseId: string) => {
    rememberBranchAnchor(parentId);
    const opening = !effectiveBackward.get(parentId)?.has(courseId);
    dispatch({ type: 'toggleBackward', parentId, courseId, active: !opening, preserveGlobalSources: opening?manualPathSources(graph,addedCourseIds,parentId):[] });
    if (opening && !visibleCourseIds.has(courseId)) setBranchFocus(previous => ({ id: parentId, courseId, direction: 'backward', version: (previous?.version ?? 0) + 1 }));
  }, [rememberBranchAnchor, effectiveBackward, visibleCourseIds,graph,addedCourseIds]);
  const collapseBackward = useCallback((courseId: string) => {
    rememberBranchAnchor(courseId);
    dispatch({ type: 'collapseBackward', courseId });
  }, [rememberBranchAnchor]);
  const resetBranches = () => {
    layoutAnchor.current = null; pendingViewport.current = undefined; setViewportState(null); setBranchFocus(null);
    dispatch({ type: 'resetBranches' }); setGraphViewVersion(previous => previous + 1);
  };
  const facultyCount = facultyOptions.filter(faculty => !faculty.id.includes('שיוך פקולטה לא זמין')).length;
  const hiddenConnections = graph.nodes.reduce((sum, node) => sum + (dependents.get(node.courseId) ?? []).filter(child => !isVisible(child.courseId)).length, 0);
  const catalogRoles = useCallback((courseId: string) => getCatalogRoles(courseId, activeCatalog, index), [activeCatalog, index]);
  const knownCount = courses.filter(course => course.requirementsStatus === 'known' || course.requirementsStatus === 'none').length;
  const termLabel = (term: string | undefined) => term ? term.replace('_', ' · ') : 'מקור הקורס';
  const openSearch = () => {
    if (mobile) document.querySelector<HTMLButtonElement>('.mobile-search-toggle')?.click();
    else document.querySelector<HTMLInputElement>('.desktop-course-search .search-input')?.focus();
  };
  const openFeedback = (courseId?: string) => {
    const origin: FeedbackOrigin = { pageUrl: feedbackPageURL(window.location.href), route: appRoute(window.location), startingCourseId: progressReady ? contextCourseId : undefined, ...(courseId ? { relevantCourseId: courseId } : {}) };
    setFiltersOpen(false);  setModal(null);
    navigateApp(courseId ? `/feedback?courseId=${encodeURIComponent(courseId)}` : '/feedback', { feedbackOrigin: origin });
  };
  const clearMarks = () => {if (window.confirm('לנקות את כל סימוני הקורסים? הענפים והמסננים יישמרו.')) setMarkings(emptyMarkedCourses());};
  const resetProgress = () => {if (window.confirm('לאפס את כל ההתקדמות השמורה, הענפים, המסננים וסימוני הקורסים בדפדפן הזה?')) {clearCourseLink(); clearSaved(); setFiltersOpen(false); closeMobileTools();}};
  const openMobileTools = () => {setFiltersOpen(false); setModal(null); setMobileToolsOpen(true);};
  if (route === 'feedback') return <Suspense fallback={<StaticPublicPage route="feedback"/>}><FeedbackPage treeCourseId={progressReady ? contextCourseId : undefined} origin={feedbackOrigin ?? { pageUrl: initialPage.current, route: 'feedback', startingCourseId: progressReady ? contextCourseId : undefined, ...(validCourseNumber(requestedReportCourse) ? { relevantCourseId: requestedReportCourse } : {}) }} courseId={feedbackOrigin?.relevantCourseId ?? (validCourseNumber(requestedReportCourse) ? requestedReportCourse : undefined)}/></Suspense>;
  if (route === 'about') return <AboutPage treeCourseId={progressReady ? contextCourseId : undefined}/>;
  if ((!dataset||!progressReady)&&!loadError&&!modal) return <StaticPublicPage route={route} onHelp={()=>setModal('help')}/>;

  return <AcademicUndoContext value={academic}><div className={`app-shell ${route==='planner'?'planner-shell':''}`} dir="rtl" inert={workspaceBlocked||undefined} aria-hidden={workspaceBlocked||undefined} style={{'--marked-course':`var(--theme-mark-accent,${MARKED_COURSE_COLOR})`} as React.CSSProperties}>
    <AppHeader onUndo={academic.undo} onFilters={()=>setFiltersOpen(true)} scopeLabel={activeCatalog?`${activeCatalog.facultyIds.map(id=>facultyOptions.find(f=>f.id===id)?.label??id).join(' / ')}${activeCatalog.durationYears?` · ${activeCatalog.durationYears} שנים`:''}`:hasFilters?'מסננים פעילים':'תואר ומסננים'} scopeDescription={activeCatalog?`${activeCatalog.officialName} · ${activeCatalog.catalogYear} · ${activeCatalog.coverage.status==='verified-listed'?'רשימות מפורשות':'מידע חלקי'}`:undefined} hasFilters={hasFilters} partialCatalog={!!activeCatalog&&activeCatalog.coverage.status!=='verified-listed'} canUndo={academic.canUndo} onSearch={()=>route==='planner'?plannerCommand('search'):openSearch()} onMore={()=>setMoreOpen(true)} view={route==='planner'?'planner':'tree'} courses={filteredCourses} allCourses={courses} filtered={hasFilters} disabled={!dataset||!progressReady} searchAll={searchAll} onSearchAllChange={setSearchAll} onSelect={route==='planner'?course=>setAcademicEditor({courseId:course.id}):addCourse} addedCourseIds={addedCourseIds} onHelp={()=>setModal('help')} onFeedback={()=>openFeedback()}/>

    {route==='tree'&&academic.error&&<div className="academic-save-warning" role="status">{academic.error} <a href="/planner" onClick={event=>{event.preventDefault();navigateApp('/planner');}}>גיבוי ושחזור התכנון</a></div>}
    {route==='planner'?dataset?<Suspense fallback={<main className="planner-loading"><h1>תכנון התואר</h1><p role="status">טוענים את התכנון והקורסים…</p></main>}><DegreePlanner onCourseRequestHandled={()=>setPlannerCourseRequest(null)} courseRequest={plannerCourseRequest} index={index} filteredIds={filteredIds} catalog={activeCatalog} store={academic} onEdit={editPlannerCourse} onTree={showPlannerCourseInTree} onFilters={()=>setFiltersOpen(true)} onTranscript={openTranscript} onCheesefork={openImport} onSearch={()=>{document.querySelector<HTMLInputElement>('.planner-tools-panel .search-input')?.focus();}}/></Suspense>:<main className="planner-loading"><h1>תכנון התואר</h1><p role="alert">לא ניתן לטעון את המאגר. התכנון השמור לא השתנה.</p><button onClick={()=>location.reload()}>טעינה מחדש</button></main>:<main className="workspace">
      <aside className="sidebar">
        <ExplorerIntro/>
        <AddedCoursesSummary courses={index} addedCourseIds={addedCourseIds} onLocate={locateAddedCourse} onRemove={id=>setCourseAdded(id,false)}/>
        <ExplorerInstructions/>
        {recent.length > 0 && <div className="recent-courses"><div className="sidebar-section-label">ביקרתם לאחרונה</div>{recent.map(id => { const course = index.get(id); return course && <button key={id} onClick={() => addCourse(course)}><span>{course.name}</span><ChevronLeft size={14}/></button>; })}</div>}
        <div className="sidebar-bottom"><div className="data-status"><span/><span>{dataset ? `${courses.length.toLocaleString('he')} קורסים · ${facultyCount} פקולטות ויחידות` : 'טוענים את מאגר הקורסים…'}</span></div><button onClick={() => setModal('data')}><Database size={14}/>על המאגר ומקורות המידע<ChevronLeft size={13}/></button><small>כל הפקולטות. מעבר לסמסטר אחד.</small></div>
      </aside>

      <section className="map-workspace" aria-label="מפת קשרי הקורסים">
        <div className="map-toolbar"><ExplorerMapHeading count={graph.nodes.length}/><div className="map-actions"><button className="mobile-graph-legend" aria-label="מקרא המפה" onClick={()=>setLegendOpen(true)}><CircleHelp size={19}/></button><button ref={filtersTrigger} className={`filters-trigger ${hasFilters ? 'active' : ''}`} aria-label="פתיחת מסנני המפה" aria-expanded={filtersOpen} disabled={!progressReady} onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={15}/><span>מסננים</span>{hasFilters && <i/>}</button>{mobile ? <button ref={mobileToolsTrigger} className="mobile-tools-trigger" type="button" aria-label="פעולות עץ" title="פעולות עץ" aria-haspopup="dialog" aria-expanded={mobileToolsOpen} aria-controls={mobileToolsOpen ? 'mobile-tools-drawer' : undefined} disabled={!progressReady} onClick={openMobileTools}><Menu size={19}/></button> : <PrerequisiteHighlightToggle enabled={highlightSatisfiedPrerequisites} onChange={setHighlightSatisfiedPrerequisites} disabled={!progressReady}/>}{!mobile && <><button onClick={resetBranches} disabled={!dataset} title="איפוס ענפי העץ"><RotateCcw size={15}/><span>איפוס ענפים</span></button><button className="layers-button" disabled={!canReduceLayer} onClick={reduceLayer}><Minus size={15}/><span>פחות שכבה</span></button><button className="layers-button" disabled={!dataset} onClick={() => dispatch({type:'expandVisible',courseIds:graph.nodes.filter(node => !node.missing).map(node => node.id)})}><Layers size={15}/><span>עוד שכבה</span></button></>}</div></div>
        {exploration.treeMessage && <div className="pin-notice" role="status">{exploration.treeMessage}</div>}
        {hasFilters && <div className={`active-filter-summary ${catalogExpanded?'is-expanded':''}`} aria-live="polite"><button className="mobile-catalog-summary" aria-expanded={catalogExpanded} onClick={()=>setCatalogExpanded(v=>!v)}><span>{activeCatalog?`${activeCatalog.officialName} · ${activeCatalog.catalogYear}`:'סינון לפי פקולטה'}</span><small>{activeCatalog?'מידע חלקי':'מסננים פעילים'} · {catalogExpanded?'פחות פרטים':'פרטים'}</small></button>{graphAnchors.some(id=>!isVisible(id))&&<span className="mobile-root-scope-warning">כולל קורסים מחוץ לסינון</span>}<div className="catalog-context-details"><strong>{activeCatalog ? `קטלוג נבחר: ${activeCatalog.officialName}${activeCatalog.track && !activeCatalog.officialName.includes(activeCatalog.track) ? ` — ${activeCatalog.track}` : ''} (${activeCatalog.catalogYear})` : 'סינון לפי פקולטה'}</strong>{activeCatalog && <span className="catalog-scope-notice">{activeCatalog.coverage.status === 'inventory-only' ? 'תכנית מתועדת בלבד · דרישות הלימודים טרם אומתו; אין רשימת קורסי המשך מאושרת' : 'ייבוא חלקי של רשימות וכללים · תנאי המקור והמידע החסר מפורטים במסננים; אין אישור זכאות אוטומטי'}</span>}<span>{selectedFaculties.size} מתוך {facultyOptions.length} אפשרויות שיוך · {filteredCourses.length} קורסים מתאימים · {hiddenConnections} קשרי המשך מוסתרים</span>{graphAnchors.some(id => !isVisible(id)) && <span className="root-filter-warning">קורסים שבחרתם מחוץ לסינון נשארים בעץ. קדמים פתוחים מוצגים ללא סינון.</span>}</div><button aria-label="איפוס כל המסננים" onClick={() => { setFacultySelection(null); setCatalogId(''); }}><X size={14}/><span>איפוס סינון</span></button></div>}
        <div className="graph-canvas">
          {mobile&&contextCourse&&<details className="mobile-selected-course-actions"><summary><bdi>{contextCourse.id}</bdi> · {contextCourse.name}</summary><div><button onClick={()=>toggleMarked(contextCourse.id)} aria-pressed={markedCourseIds.has(contextCourse.id)}><Check size={18}/>{markedCourseIds.has(contextCourse.id)?'ביטול סימון אישי':'סימון אישי'}</button><button onClick={()=>document.querySelector<HTMLButtonElement>(`[data-id="${contextCourse.id}"] .node-info`)?.click()}><CircleHelp size={18}/>פרטי קדמים</button><button onClick={()=>toggleForward(contextCourse.id)}><GitBranch size={18}/>קורסי המשך</button><a href={officialSourceURL(contextCourse.source.url)} target="_blank" rel="noopener noreferrer">מקור רשמי</a></div></details>}

          <MobileCourseSearch blocked={mobileToolsOpen || filtersOpen || importOpen || transcriptOpen || mandatoryOpen || !!modal} courses={filteredCourses} allCourses={courses} filtered={hasFilters} disabled={!dataset || !progressReady} searchAll={searchAll} onSearchAllChange={setSearchAll} onSelect={addCourse} addedCourseIds={addedCourseIds}/>
          {dataset && progressReady ? <>
            <ExplorerContext.Provider value={{ academicStatuses, onAcademicCourse:courseId=>setAcademicEditor({courseId,entryId:academicBadgeEntries(academic.state,index).get(courseId)?.id}), courses: index, dependents, expandedForward:effectiveForward, activeForwardConnections, expandedBackward:effectiveBackward, addedCourseIds, setCourseAdded, collapseBackward, focusedCourseId, toggleForward, toggleBackward, catalogTerm: String(dataset.meta.latestTerm), isVisible, activeCatalog, catalogRoles, hasFilters, markedCourseIds, suppressCoursePanels: mobileToolsOpen || filtersOpen || importOpen || transcriptOpen || mandatoryOpen || !!modal || !!academicEditor, highlightSatisfiedPrerequisites, prerequisiteSatisfaction, toggleMarked, hiddenForwardConnections, hideForwardConnection, restoreForwardConnection, revealAllForwardConnections, reportCourse:openFeedback }}>
              <ReactFlow<CourseFlowNode> nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} minZoom={0.15} maxZoom={1.8} nodesConnectable={false} nodesDraggable={false} elementsSelectable={false} panOnDrag zoomOnDoubleClick={false} defaultViewport={viewportState??undefined} onMoveEnd={(_,viewport)=>setViewportState(viewport)} proOptions={{ hideAttribution: true }}>
                <Background variant={BackgroundVariant.Dots} gap={22} size={1.1} color="var(--graph-grid)"/>
              </ReactFlow>
              {graphAnchors.length === 0 && <div className="loading-state empty-graph-state" role="status"><Search size={28}/><h2>לא הוספתם קורסים עדיין</h2><p>חפשו קורס כדי להתחיל לבנות את העץ שלכם.</p><button onClick={openSearch}>חיפוש מקצוע</button></div>}
            </ExplorerContext.Provider>
            <div className="canvas-direction"><span><span className="direction-line forward"/>קורסי המשך <ArrowLeft size={13}/></span><span><ArrowRight size={13}/> קדמים<span className="direction-line backward"/></span></div>
            <div className="canvas-controls" dir="ltr"><button aria-label="הגדלת המפה" title="הגדלה" onClick={() => zoomIn({ duration: 250 })}><Plus size={18}/></button><span>{Math.round(zoom * 100)}%</span><button aria-label="הקטנת המפה" title="הקטנה" onClick={() => zoomOut({ duration: 250 })}><Minus size={18}/></button><i/><button aria-label="התאמת המפה למסך" title="התאמה למסך" onClick={() => setFitRequested(value => value + 1)}><Focus size={18}/></button></div>
            {!mobile && <div className="map-legend"><span className="legend-title">מקרא</span><span><i className="legend-faculty"/>מסגרת: פקולטה</span><span><i className="legend-marked"/>סימון אישי</span><span><i className="legend-node strong"/>קדם חזק</span><span><i className="legend-node concurrent"/>מקצוע צמוד</span><button aria-label="הסבר על סוגי הקשרים" onClick={() => setModal('help')}><CircleHelp size={14}/></button></div>}
            <div className="canvas-pan-hint"><Move size={13}/>גררו להזזה · גללו לשינוי קנה מידה</div>
            {graphAnchors.length === 1 && graph.nodes.length === 1 && <div className="single-node-hint">{successors.length > 0 && successors.every(child => !isVisible(child.courseId)) ? 'קורסי ההמשך מוסתרים על ידי המסננים. אפשר לשנות סינון; חקירת קדמים נשארת פתוחה.' : successors.some(child=>isVisible(child.courseId)&&hiddenForwardConnections.has(forwardConnectionId(soleCourseId,child.courseId,child.relation))) ? 'ענפים מוסתרים אישית. אפשר להחזירם דרך ״הצגת ענפים״ ליד הקורס.' : successors.length === 0 ? 'אין במאגר קורסי המשך לקורס הזה. אפשר לחקור את הקדמים או לבחור קורס אחר.' : 'לחצו על + בכרטיס כדי לפתוח את קורסי ההמשך.'}</div>}
          </> : loadError ? <div className="loading-state"><CircleHelp size={32}/><h2>לא הצלחנו לטעון את המאגר</h2><p>בדקו את החיבור ונסו שוב.</p><button onClick={() => window.location.reload()}>טעינה מחדש</button></div> : <ExplorerLoadingContent/>}
        </div>
        <div className={`map-footnote ${graph.truncated?'has-warning':''}`}><ShieldCheck size={15}/><p>{graph.truncated && <strong role="status">המפה גדולה מאוד, ולכן מוצג חלק ממנה. צמצמו ענפים או מסננים כדי להמשיך. </strong>}<span className="map-permanent-explanation">קשר במפה מציין דרישה לקורס. ייתכנו דרישות נוספות או חלופיות — בדקו את כלל הקדמים המלא בחלונית הקורס.</span></p><button onClick={() => setModal('data')}>פרטי המאגר<ExternalLink size={12}/></button></div>
      </section>
    </main>}
    {route==='planner'?<SiteFooter treeCourseId={contextCourseId}/>:<SiteFooter markedCourseQuantities={markedCourseQuantities} onQuantityChange={changeMarkedQuantity} treeCourseId={contextCourseId} courses={index} markedCourseIds={markedCourseIds} addedCourseIds={addedCourseIds} visibleCourseIds={visibleCourseIds} onAddedChange={setCourseAdded} onLocateAddedCourse={locateAddedCourse} onFocusCourse={focusCourse} onImportCourses={progressReady ? openImport : undefined} onTranscriptImport={progressReady ? openTranscript : undefined} onClearAddedCourses={clearAddedCourses} onToggleMarked={toggleMarked} markedCount={markedCourseIds.size} storageAvailable={storageAvailable} onClearMarks={clearMarks} onResetProgress={resetProgress}/>}

    {moreOpen&&<MobileMore view={route==='planner'?'planner':'tree'} onClose={()=>setMoreOpen(false)} onFilters={()=>setFiltersOpen(true)} onTranscript={openTranscript} onCheesefork={openImport} onTreeActions={openMobileTools} onHelp={()=>setModal('help')} onFeedback={()=>openFeedback()} onData={()=>setModal('data')} onResetTree={resetProgress}/>}
    {mobile && mobileToolsOpen && <MobileToolsDrawer markedCourseQuantities={markedCourseQuantities} onQuantityChange={changeMarkedQuantity} courses={index} addedCourseIds={addedCourseIds} markedCourseIds={markedCourseIds} visibleCourseIds={visibleCourseIds} highlightSatisfiedPrerequisites={highlightSatisfiedPrerequisites} storageAvailable={storageAvailable} onAddedChange={setCourseAdded} onLocateAddedCourse={locateAddedCourse} onFocusCourse={focusCourse} onImportCourses={progressReady ? openImport : undefined} onTranscriptImport={progressReady ? openTranscript : undefined} onClearAddedCourses={clearAddedCourses} onToggleMarked={toggleMarked} onHighlightChange={setHighlightSatisfiedPrerequisites} onExpandLayer={() => dispatch({type:'expandVisible',courseIds:graph.nodes.filter(node => !node.missing).map(node => node.id)})} onReduceLayer={reduceLayer} canReduceLayer={canReduceLayer} onResetBranches={resetBranches} onClearMarks={clearMarks} onResetProgress={resetProgress} onClose={closeMobileTools} triggerRef={mobileToolsTrigger} fallbackFocusRef={filtersTrigger}/>}
    {academicEditor&&<Suspense fallback={<ImportLoading title="עריכת רשומה אקדמית" onClose={()=>setAcademicEditor(null)}/>}><AcademicCourseEditor key={academicEditor.courseId} courseId={academicEditor.courseId} entryId={academicEditor.entryId} index={index} catalog={activeCatalog} store={academic} onClose={()=>setAcademicEditor(null)}/></Suspense>}
    {academic.pendingReview&&<Suspense fallback={<ImportLoading onClose={academic.cancelReview}/>}><AcademicConflictDialog previous={academic.pendingReview.previous} candidate={academic.pendingReview.state} conflicts={academic.pendingReview.conflicts} existing={academic.pendingReview.existing} index={index} onClose={academic.cancelReview} onConfirm={academic.confirmReview} error={academic.error}/></Suspense>}
    {transcriptOpen && <Suspense fallback={<ImportLoading onClose={closeTranscript}/>}><TranscriptImport defaultAcademic={route==='planner'} onAcademicConfirm={(choices,selected)=>{const result=importAcademicTranscript(academic.state,choices,selected,index);if(!academic.send({type:'replace',state:result.state}))throw Error('Academic import rejected');return {added:result.added,updated:result.updated,conflicts:result.conflicts,pending:academic.isReviewPending()};}} courses={index} markings={markings} onConfirm={confirmTranscript} onClose={closeTranscript}/></Suspense>}
    {mandatoryOpen && activeCatalog && <Suspense fallback={<ImportLoading onClose={closeMandatory}/>}><MandatoryImport catalog={activeCatalog} courses={index} addedCourseIds={addedCourseIds} isVisible={isVisible} onConfirm={addMandatory} onClose={closeMandatory}/></Suspense>}
    {importOpen && <Suspense fallback={<ImportLoading onClose={closeImport}/>}><CheeseforkImport academicState={academic.state} semesters={academic.state.semesters} currentSemester={academic.state.currentSemester} defaultPlanner={route==='planner'} onPlanConfirm={(ids,location)=>{const additions=[...new Set(ids.map(id=>resolveCourseId(id,index)??id))];if(!academic.send({type:'replace',state:{...academic.state,entries:[...academic.state.entries,...additions.map(courseId=>({id:newId(),courseId,location,status:'planned' as const,quantity:1}))]}}))throw Error('Academic import rejected');return {added:additions.length,marked:0,unchanged:ids.length-additions.length,pending:academic.isReviewPending()};}} courses={index} addedCourseIds={addedCourseIds} markedCourseIds={markedCourseIds} onConfirm={importCourses} onClose={closeImport} returnFocus={importReturnFocus.current}/></Suspense>}
    {filtersOpen && <Suspense fallback={<div className="filter-loading" role="status">טוענים מסננים…</div>}><FilterPanel courseSelectionTarget={route==='planner'?'planner':'tree'} faculties={facultyOptions} selected={selectedFaculties} onFacultiesChange={setFacultySelection} catalogs={catalogs} catalogError={catalogError} activeCatalog={activeCatalog} onCatalogChange={id=>{setCatalogId(id);const program=catalogs?.programs.find(p=>p.id===id);if(program)setCatalogYear(program.catalogYear);}} tab={filterTab} onTabChange={setFilterTab} year={catalogYear} onYearChange={setCatalogYear} catalogFaculty={catalogFaculty} onCatalogFacultyChange={setCatalogFaculty} courses={index} onCourseSelect={route==='planner'?course=>setPlannerCourseRequest(previous=>({courseId:course.id,sequence:(previous?.sequence??0)+1})):addCourse} onMandatoryImport={()=>setMandatoryOpen(true)} onClose={closeFilters}/></Suspense> }
    {legendOpen&&<GraphLegend onClose={()=>setLegendOpen(false)}/>}
    {modal && createPortal(<div ref={modalLayer} inert={modalCovered||undefined} aria-hidden={modalCovered||undefined} style={modalStyle} className={`modal-overlay${modal==='help'?' tutorial-overlay':''}`} onClick={e => { if (e.target === e.currentTarget) setModal(null); }}><div className={`modal ${modal === 'help' ? 'help-modal' : 'data-modal'}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" onKeyDown={event => {
      if (event.key !== 'Tab') return;
      const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button,a[href],summary,input,select,textarea,[tabindex="0"]')).filter(el => !el.hasAttribute('disabled') && el.getClientRects().length > 0);
      const first = elements[0]; const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>{modal==='data'&&<header className="data-modal-heading"><button className="modal-close icon-button" aria-label="סגירה" onClick={() => setModal(null)}><X size={20}/></button><span className="modal-icon"><Database size={25}/></span><h2 id="modal-title">הנתונים שמאחורי המפה</h2></header>}
      {modal === 'help' ? <HelpGuide courses={index} onClose={()=>setModal(null)}/> : <div className="data-modal-body"><p>מאגר מאוחד של קורסי הטכניון מכל הפקולטות, ממספר סמסטרים ושנים. המפה אינה תכנית לימודים לסמסטר מסוים.</p><div className="dataset-stats"><div><strong>{courses.length.toLocaleString('he')}</strong><span>קורסים במאגר</span></div><div><strong>{facultyCount}</strong><span>פקולטות ויחידות במקור</span></div><div><strong>{knownCount.toLocaleString('he')}</strong><span>רשומות ללא עמימות במקור</span></div></div><p className="coverage-note">{dataset?.courses.length.toLocaleString('he')} רשומות SAP ו־{catalogs?.referencedCourses?.length ?? 0} הפניות קטלוג ללא פרטי קדמים<br/>{String(dataset?.meta.termCount ?? 8)} סמסטרים במאגר · {String(dataset?.meta.earliestTerm ?? "")} עד {String(dataset?.meta.latestTerm ?? "")}<br/>{String((dataset?.meta.requirementStatuses as Record<string, number>)?.unparsed ?? 0)} כללים עמומים אינם מופיעים כקשרים · {String(dataset?.meta.missingReferencedCourseCount ?? 0)} הפניות לקורסים ללא רשומה מלאה</p><ul className="source-policy"><li>לכל קורס נשמרת הרשומה העדכנית ביותר במקורות שנאספו. כללים מסמסטרים שונים אינם מחוברים זה לזה.</li><li>מספרי קורס ישנים מזוהים באמצעות כינויים מפורשים. הרשומה נשמרת לפי המספר העדכני במקור.</li><li>מידע חסר או עמום מסומן כחסר; לא נוצרים עבורו קשרים משוערים.</li><li>מקצועות חופפים ומקצועות ללא זיכוי נוסף אינם קדמים ואינם הופכים לקשרים במפה.</li></ul>{contextCourse && <div className="current-source"><strong>מקור הקורס הממוקד</strong><span>{contextCourse.name} · {termLabel(contextCourse.source.term)}</span><a href={officialSourceURL(contextCourse.source.url)} target="_blank" rel="noopener noreferrer">עמוד הקורס בקטלוג הטכניון <ExternalLink size={13}/></a></div>}<div className="source-links"><a href="https://github.com/michael-maltsev/technion-sap-info-fetcher" target="_blank" rel="noopener noreferrer">מאגר נתוני SAP <ExternalLink size={13}/></a><a href="data/courses.json" download>הורדת המאגר המעובד <ArrowDownLeft size={13}/></a></div><p className="modal-note">דרישות עשויות להשתנות בין שנים. לפני רישום, בדקו את הקטלוג הרשמי ואת התקנון החל עליכם. מידע חלקי אינו מעיד שאין לקורס קדמים.</p><details className="planner-data-limit"><summary>תכנית מומלצת ומבחנים — זמינות המידע</summary><p>אין במאגר הנוכחי שיוך רשמי אמין לסמסטרים או מועדי מבחן מעודכנים. לא מוצגים תאריכים משוערים.</p></details></div>}
      {modal==='data'&&<footer className="data-modal-footer"><button className="modal-primary" onClick={() => setModal(null)}><Check size={16}/>ממשיכים לגלות</button></footer>}
    </div></div>,document.body)}
  </div></AcademicUndoContext>;
}
