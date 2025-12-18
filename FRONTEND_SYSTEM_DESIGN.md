# Frontend System Design & Architecture - Senior Interview Guide

## Table of Contents

1. [Frontend System Design Overview](#frontend-system-design-overview)
2. [Rendering Patterns](#rendering-patterns)
3. [State Management Architecture](#state-management-architecture)
4. [Performance Optimization](#performance-optimization)
5. [Caching Strategies](#caching-strategies)
6. [Code Organization & Architecture](#code-organization--architecture)
7. [API Integration Patterns](#api-integration-patterns)
8. [Security Considerations](#security-considerations)
9. [Build & Deployment](#build--deployment)
10. [Monitoring & Observability](#monitoring--observability)
11. [Common System Design Questions](#common-system-design-questions)

---

## Frontend System Design Overview

### What is Frontend System Design?

> **Frontend system design is about architecting scalable, performant, and maintainable client-side applications while considering user experience, performance, and business requirements.**

### Key Differences: Frontend vs Backend System Design

| Aspect | Backend System Design | Frontend System Design |
|--------|----------------------|------------------------|
| **Focus** | Data flow, databases, APIs | User experience, rendering, performance |
| **Scalability** | Handle millions of requests | Handle bundle size, render performance |
| **Metrics** | QPS, latency, throughput | FCP, LCP, TTI, bundle size |
| **Constraints** | Server resources, database | Browser limits, network, device capability |
| **Caching** | Redis, database cache | Browser cache, CDN, service workers |

### Senior Frontend Interview Approach

When asked to design a system (e.g., "Design Twitter feed"), follow this framework:

```
1. CLARIFY REQUIREMENTS (5 min)
   - Functional: What features?
   - Non-functional: Performance? Scale? Offline?
   - Constraints: Browser support? Mobile?

2. HIGH-LEVEL ARCHITECTURE (10 min)
   - Component structure
   - Data flow
   - State management
   - API integration

3. DEEP DIVES (20 min)
   - Performance optimization
   - Caching strategy
   - Rendering approach
   - Error handling

4. TRADE-OFFS (5 min)
   - Discuss alternatives
   - Explain choices
   - Acknowledge limitations
```

---

## Rendering Patterns

### Overview of Rendering Strategies

| Pattern | When Rendered | Use Case | SEO | Performance |
|---------|---------------|----------|-----|-------------|
| **CSR** (Client-Side) | Browser (runtime) | Dashboards, admin panels | ❌ Poor | Slow FCP, fast navigation |
| **SSR** (Server-Side) | Server (per request) | E-commerce, blogs | ✅ Good | Fast FCP, slower TTFB |
| **SSG** (Static Generation) | Build time | Marketing sites, docs | ✅ Excellent | Fastest |
| **ISR** (Incremental Static) | Build + revalidate | News sites, product pages | ✅ Good | Fast + fresh content |

### 1. Client-Side Rendering (CSR)

**How it works:**
```
1. Server sends minimal HTML + JS bundle
2. Browser downloads JS
3. JS executes and renders UI
4. Fetches data from API
5. Updates UI
```

**Example (React):**
```jsx
function App() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/api/data')
      .then(res => res.json())
      .then(setData);
  }, []);

  if (!data) return <Spinner />;
  return <Dashboard data={data} />;
}
```

**Pros:**
- ✅ Rich interactivity
- ✅ Fast subsequent navigation
- ✅ Simple server setup

**Cons:**
- ❌ Slow initial load (large JS bundle)
- ❌ Poor SEO (content not in HTML)
- ❌ Blank screen while loading

**When to use:** Internal dashboards, admin panels, apps requiring auth

### 2. Server-Side Rendering (SSR)

**How it works:**
```
1. User requests page
2. Server renders React to HTML
3. Server sends populated HTML
4. Browser shows content immediately
5. JS hydrates (makes interactive)
```

**Example (Next.js):**
```jsx
export async function getServerSideProps(context) {
  const data = await fetch('https://api.example.com/data');
  return { props: { data } };
}

function Page({ data }) {
  return <Dashboard data={data} />;
}
```

**Pros:**
- ✅ Fast First Contentful Paint
- ✅ Good SEO (content in HTML)
- ✅ Works without JS

**Cons:**
- ❌ Slower TTFB (server renders each request)
- ❌ More server load
- ❌ Complex infrastructure

**When to use:** E-commerce product pages, blogs, public content needing SEO

### 3. Static Site Generation (SSG)

**How it works:**
```
1. Build time: Fetch all data
2. Generate HTML for every page
3. Deploy static files to CDN
4. User gets pre-built HTML instantly
```

**Example (Next.js):**
```jsx
export async function getStaticProps() {
  const data = await fetch('https://api.example.com/data');
  return { props: { data }, revalidate: 3600 }; // Revalidate every hour
}

function Page({ data }) {
  return <Content data={data} />;
}
```

**Pros:**
- ✅ Fastest possible (served from CDN)
- ✅ Excellent SEO
- ✅ Cheap hosting
- ✅ No server needed

**Cons:**
- ❌ Build time grows with pages
- ❌ Stale content (rebuild needed)
- ❌ Not suitable for dynamic data

**When to use:** Marketing sites, documentation, blogs

### 4. Incremental Static Regeneration (ISR)

**How it works:**
```
1. Generate pages at build time
2. Serve stale content immediately
3. Regenerate in background after TTL
4. Next request gets fresh content
```

**Example (Next.js):**
```jsx
export async function getStaticProps() {
  const data = await fetch('https://api.example.com/products');
  return {
    props: { data },
    revalidate: 60 // Regenerate every 60 seconds
  };
}
```

**Pros:**
- ✅ Fast like SSG
- ✅ Fresh content
- ✅ Scales to millions of pages

**Cons:**
- ❌ Still shows stale data initially
- ❌ Requires Next.js or similar

**When to use:** News sites, product catalogs, frequently updated content

### Decision Tree: Which Rendering Pattern?

```
Need SEO?
├─ No → CSR
└─ Yes
   ├─ Content changes often?
   │  ├─ Yes (per request) → SSR
   │  ├─ Yes (periodic) → ISR
   │  └─ No → SSG
   └─ Static or dynamic?
      ├─ Static → SSG
      └─ Dynamic → SSR
```

---

## State Management Architecture

### When Do You Need State Management?

**Simple Apps (No Library Needed):**
- Component state (useState)
- Props drilling is manageable
- Few shared states

**Complex Apps (Use Library):**
- State shared across many components
- Complex data flows
- Frequent updates from multiple sources

### State Management Options

| Solution | Use Case | Learning Curve | Bundle Size |
|----------|----------|----------------|-------------|
| **React Context** | Simple global state | Low | 0KB (built-in) |
| **Redux** | Complex, predictable state | High | ~8KB |
| **Zustand** | Simple global state | Low | ~1KB |
| **Jotai** | Atomic state | Low | ~3KB |
| **MobX** | Reactive state | Medium | ~16KB |
| **Recoil** | Complex, async state | Medium | ~21KB |
| **TanStack Query** | Server state only | Medium | ~12KB |

### Redux Pattern (Still Relevant)

**When to use:**
- Large teams (predictable patterns)
- Complex state logic
- Time-travel debugging needed
- Middleware required (logging, analytics)

**Architecture:**
```
┌──────────────────────────────────────┐
│            Component                 │
│  ┌────────────┐   ┌──────────────┐  │
│  │   Action   │──>│   Dispatch   │  │
│  └────────────┘   └──────────────┘  │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│           Middleware                 │
│  (logging, async, analytics)         │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│           Reducer                    │
│  (pure function: state + action)     │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│            Store                     │
│  (single source of truth)            │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│          Selector                    │
│  (derive data, memoization)          │
└────────────┬─────────────────────────┘
             │
             ↓
        Component Re-render
```

### Modern Pattern: Server State vs Client State

**Separate concerns:**

```jsx
// ❌ Old way: Everything in Redux
const posts = useSelector(state => state.posts);
const dispatch = useDispatch();

useEffect(() => {
  dispatch(fetchPosts());
}, []);

// ✅ New way: Server state in React Query, Client state in Zustand
import { useQuery } from '@tanstack/react-query';
import { useStore } from './store';

function Posts() {
  // Server state (React Query)
  const { data: posts } = useQuery(['posts'], fetchPosts);

  // Client state (Zustand)
  const { selectedId, setSelectedId } = useStore();

  return (
    <div>
      {posts?.map(post => (
        <Post
          key={post.id}
          post={post}
          selected={selectedId === post.id}
          onClick={() => setSelectedId(post.id)}
        />
      ))}
    </div>
  );
}
```

### State Management Decision Tree

```
What type of state?
├─ Server data (API, database)
│  └─ Use: TanStack Query / SWR
│
├─ UI state (modals, tabs, forms)
│  ├─ Local to component → useState
│  ├─ Shared across few components → Props / Context
│  └─ Shared globally → Zustand / Jotai
│
└─ Complex business logic
   └─ Use: Redux Toolkit (with Redux Toolkit Query for API)
```

---

## Performance Optimization

### Core Web Vitals (Google's Metrics)

| Metric | What It Measures | Target | How to Improve |
|--------|------------------|--------|----------------|
| **LCP** (Largest Contentful Paint) | Loading performance | <2.5s | Optimize images, code split, CDN |
| **FID** (First Input Delay) | Interactivity | <100ms | Reduce JS, defer non-critical |
| **CLS** (Cumulative Layout Shift) | Visual stability | <0.1 | Reserve space, use dimensions |
| **FCP** (First Contentful Paint) | When content appears | <1.8s | Inline critical CSS, preload fonts |
| **TTI** (Time to Interactive) | Full interactivity | <3.8s | Code splitting, lazy loading |

### 1. Code Splitting & Lazy Loading

**Problem:** Large bundle = slow initial load

**Solution:** Load code on demand

```jsx
// ❌ Bad: Everything loaded upfront
import Dashboard from './Dashboard';
import Settings from './Settings';
import Profile from './Profile';

// ✅ Good: Load on demand
const Dashboard = lazy(() => import('./Dashboard'));
const Settings = lazy(() => import('./Settings'));
const Profile = lazy(() => import('./Profile'));

function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
    </Suspense>
  );
}
```

**Result:** Initial bundle shrinks from 500KB → 100KB

### 2. Image Optimization

**Techniques:**

```jsx
// 1. Use next-gen formats (WebP, AVIF)
<picture>
  <source srcSet="image.avif" type="image/avif" />
  <source srcSet="image.webp" type="image/webp" />
  <img src="image.jpg" alt="Fallback" />
</picture>

// 2. Lazy load images
<img src="image.jpg" loading="lazy" alt="Description" />

// 3. Responsive images
<img
  srcSet="
    image-320w.jpg 320w,
    image-640w.jpg 640w,
    image-1280w.jpg 1280w
  "
  sizes="(max-width: 640px) 320px, 640px"
  src="image-640w.jpg"
  alt="Description"
/>

// 4. Use CDN with image optimization (Cloudinary, Imgix)
<img src="https://res.cloudinary.com/.../w_800,f_auto,q_auto/image.jpg" />
```

### 3. Virtual Scrolling

**Problem:** Rendering 10,000 items crashes browser

**Solution:** Only render visible items

```jsx
import { FixedSizeList } from 'react-window';

function LargeList({ items }) {
  const Row = ({ index, style }) => (
    <div style={style}>
      {items[index].name}
    </div>
  );

  return (
    <FixedSizeList
      height={600}
      itemCount={items.length}
      itemSize={50}
      width="100%"
    >
      {Row}
    </FixedSizeList>
  );
}

// Renders only ~20 items instead of 10,000
```

### 4. Memoization

**Prevent unnecessary re-renders:**

```jsx
// 1. useMemo - expensive calculations
const expensiveValue = useMemo(() => {
  return heavyComputation(data);
}, [data]);

// 2. useCallback - stable function references
const handleClick = useCallback(() => {
  doSomething(value);
}, [value]);

// 3. React.memo - prevent component re-renders
const ExpensiveComponent = React.memo(({ data }) => {
  return <div>{/* Complex rendering */}</div>;
});
```

### 5. Bundle Size Optimization

**Techniques:**

```javascript
// 1. Tree shaking - import only what you need
// ❌ Bad
import _ from 'lodash';

// ✅ Good
import debounce from 'lodash/debounce';

// 2. Analyze bundle
// npm run build -- --stats
// Use webpack-bundle-analyzer

// 3. Dynamic imports for heavy libraries
const Chart = lazy(() => import('chart.js'));

// 4. Replace heavy libraries
// Moment.js (200KB) → date-fns (13KB)
// Lodash full → lodash-es (tree-shakeable)
```

### Performance Checklist

```
✅ Code splitting (route-based minimum)
✅ Lazy load images (loading="lazy")
✅ Use CDN for static assets
✅ Compress images (WebP/AVIF)
✅ Minify JS/CSS
✅ Enable gzip/brotli compression
✅ Preload critical resources
✅ Defer non-critical JS
✅ Use service worker for caching
✅ Implement virtual scrolling for long lists
✅ Memoize expensive computations
✅ Optimize fonts (font-display: swap)
✅ Remove unused CSS (PurgeCSS)
✅ Monitor bundle size (size budget)
```

---

## Caching Strategies

### Caching Layers

```
User Request
    ↓
┌─────────────────────────┐
│   Browser Cache         │  ← 1. Cache-Control, ETag
└─────────────────────────┘
    ↓ (miss)
┌─────────────────────────┐
│   Service Worker        │  ← 2. Offline support
└─────────────────────────┘
    ↓ (miss)
┌─────────────────────────┐
│   CDN                   │  ← 3. Edge caching
└─────────────────────────┘
    ↓ (miss)
┌─────────────────────────┐
│   Origin Server         │  ← 4. Server response
└─────────────────────────┘
```

### 1. HTTP Caching (Browser)

**Cache-Control headers:**

```javascript
// Immutable assets (with hash in filename)
// app.abc123.js, logo.def456.png
Cache-Control: public, max-age=31536000, immutable

// HTML (never cache, always revalidate)
Cache-Control: no-cache

// API responses (cache but revalidate)
Cache-Control: public, max-age=60, must-revalidate
```

**Strategy:**
- **Static assets with hash**: Cache forever (`max-age=31536000`)
- **HTML**: Never cache (`no-cache`)
- **API data**: Short cache with revalidation (`max-age=60`)

### 2. Service Worker Caching

**Strategies:**

```javascript
// 1. Cache First (static assets)
// Try cache, fallback to network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});

// 2. Network First (API)
// Try network, fallback to cache
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});

// 3. Stale While Revalidate (best UX)
// Return cache immediately, update in background
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.open('my-cache').then((cache) => {
      return cache.match(event.request).then((cachedResponse) => {
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });
        return cachedResponse || fetchPromise;
      });
    })
  );
});
```

### 3. Application-Level Caching

**React Query / SWR pattern:**

```jsx
import { useQuery } from '@tanstack/react-query';

function UserProfile({ userId }) {
  const { data, isLoading } = useQuery(
    ['user', userId],
    () => fetchUser(userId),
    {
      staleTime: 5 * 60 * 1000,       // Data fresh for 5 min
      cacheTime: 10 * 60 * 1000,      // Cache kept for 10 min
      refetchOnWindowFocus: true,     // Refresh when tab focused
      refetchOnReconnect: true,       // Refresh when online again
    }
  );

  if (isLoading) return <Spinner />;
  return <Profile user={data} />;
}
```

**Benefits:**
- Automatic caching
- Background refetching
- Deduplication (same query won't fetch twice)
- Optimistic updates

### 4. CDN Caching

**Strategy:**
- Serve static assets from CDN (Cloudflare, AWS CloudFront)
- Edge locations = faster delivery
- Cache assets close to users

**Example:**
```
Before CDN:
User (Tokyo) → Server (US) = 200ms latency

With CDN:
User (Tokyo) → CDN Edge (Tokyo) = 10ms latency
```

### Caching Decision Matrix

| Content Type | Strategy | Cache Duration | Why |
|--------------|----------|----------------|-----|
| **JS/CSS (with hash)** | Cache forever | 1 year | Immutable (new version = new hash) |
| **Images (with hash)** | Cache forever | 1 year | Immutable |
| **HTML** | No cache | 0 | Contains latest resource links |
| **API (user data)** | Stale-while-revalidate | 1-5 min | Fresh but instant |
| **API (static data)** | Cache first | 1 hour | Rarely changes |
| **Fonts** | Cache | 1 year | Rarely change |

---

## Code Organization & Architecture

### Component Architecture Patterns

### 1. Atomic Design

**Structure:**
```
components/
├── atoms/           ← Smallest units (Button, Input, Label)
├── molecules/       ← Simple combinations (SearchBar = Input + Button)
├── organisms/       ← Complex components (Header, Card, Form)
├── templates/       ← Page layouts (with placeholders)
└── pages/           ← Actual pages (with real content)
```

**Example:**
```jsx
// Atom
function Button({ children, onClick }) {
  return <button onClick={onClick}>{children}</button>;
}

// Molecule
function SearchBar({ onSearch }) {
  return (
    <div>
      <Input placeholder="Search..." />
      <Button onClick={onSearch}>Search</Button>
    </div>
  );
}

// Organism
function Header({ user }) {
  return (
    <header>
      <Logo />
      <SearchBar onSearch={handleSearch} />
      <UserMenu user={user} />
    </header>
  );
}
```

### 2. Feature-Based Structure (Recommended)

**Structure:**
```
src/
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── api/
│   │   ├── utils/
│   │   └── index.ts
│   ├── dashboard/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── index.ts
│   └── products/
│       ├── components/
│       ├── hooks/
│       └── index.ts
├── shared/
│   ├── components/  ← Shared UI components
│   ├── hooks/       ← Shared hooks
│   ├── utils/       ← Shared utilities
│   └── types/       ← Shared TypeScript types
└── App.tsx
```

**Benefits:**
- Features are self-contained
- Easy to find related code
- Can extract to separate package easily
- Scales well

### 3. Design Patterns

#### Container/Presentational Pattern

```jsx
// Presentational (UI only, no logic)
function UserListUI({ users, onUserClick }) {
  return (
    <ul>
      {users.map(user => (
        <li key={user.id} onClick={() => onUserClick(user)}>
          {user.name}
        </li>
      ))}
    </ul>
  );
}

// Container (logic, data fetching)
function UserListContainer() {
  const { data: users } = useQuery(['users'], fetchUsers);
  const navigate = useNavigate();

  const handleUserClick = (user) => {
    navigate(`/users/${user.id}`);
  };

  return <UserListUI users={users} onUserClick={handleUserClick} />;
}
```

#### Custom Hooks Pattern

```jsx
// Encapsulate logic in hooks
function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged((user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const login = async (email, password) => {
    await signIn(email, password);
  };

  const logout = async () => {
    await signOut();
  };

  return { user, loading, login, logout };
}

// Usage
function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <Spinner />;
  if (!user) return <Login />;

  return (
    <div>
      <Header user={user} onLogout={logout} />
      <Routes />
    </div>
  );
}
```

---

## API Integration Patterns

### 1. REST API Best Practices

**Structure:**

```javascript
// api/client.js - Base client
const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors globally
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// api/users.js - Feature-specific API
export const usersApi = {
  getAll: () => apiClient.get('/users'),
  getById: (id) => apiClient.get(`/users/${id}`),
  create: (data) => apiClient.post('/users', data),
  update: (id, data) => apiClient.patch(`/users/${id}`, data),
  delete: (id) => apiClient.delete(`/users/${id}`)
};
```

### 2. Error Handling Pattern

```jsx
function useApiCall() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const execute = async (apiFunction, ...args) => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiFunction(...args);
      setData(response.data);
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'An error occurred';
      setError(errorMessage);

      // Show toast notification
      toast.error(errorMessage);

      // Log to error tracking (Sentry)
      Sentry.captureException(err);

      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { data, error, loading, execute };
}

// Usage
function UserProfile() {
  const { execute, loading, error } = useApiCall();

  const handleSave = async (userData) => {
    try {
      await execute(usersApi.update, userId, userData);
      toast.success('Profile updated!');
    } catch (err) {
      // Error already handled by hook
    }
  };

  return (
    <Form onSubmit={handleSave} loading={loading} error={error} />
  );
}
```

### 3. Optimistic Updates

```jsx
import { useMutation, useQueryClient } from '@tanstack/react-query';

function useLikePost() {
  const queryClient = useQueryClient();

  return useMutation(
    (postId) => api.likePost(postId),
    {
      // Optimistic update
      onMutate: async (postId) => {
        // Cancel outgoing refetches
        await queryClient.cancelQueries(['post', postId]);

        // Snapshot previous value
        const previous = queryClient.getQueryData(['post', postId]);

        // Optimistically update
        queryClient.setQueryData(['post', postId], (old) => ({
          ...old,
          likes: old.likes + 1,
          isLiked: true
        }));

        // Return context with snapshot
        return { previous };
      },

      // Rollback on error
      onError: (err, postId, context) => {
        queryClient.setQueryData(['post', postId], context.previous);
        toast.error('Failed to like post');
      },

      // Refetch on success
      onSuccess: (data, postId) => {
        queryClient.invalidateQueries(['post', postId]);
      }
    }
  );
}

// Usage
function Post({ post }) {
  const likeMutation = useLikePost();

  return (
    <div>
      <h2>{post.title}</h2>
      <button
        onClick={() => likeMutation.mutate(post.id)}
        disabled={likeMutation.isLoading}
      >
        {post.isLiked ? 'Unlike' : 'Like'} ({post.likes})
      </button>
    </div>
  );
}
```

---

## Security Considerations

### 1. XSS (Cross-Site Scripting) Prevention

**Problem:** User input rendered as HTML can execute malicious scripts

```jsx
// ❌ DANGEROUS - XSS vulnerability
function Comment({ text }) {
  return <div dangerouslySetInnerHTML={{ __html: text }} />;
}

// User input: <img src=x onerror="alert('XSS')">
// Result: Script executes!

// ✅ SAFE - React auto-escapes
function Comment({ text }) {
  return <div>{text}</div>;
}

// User input: <img src=x onerror="alert('XSS')">
// Result: &lt;img src=x onerror="alert('XSS')"&gt; (displayed as text)
```

**When you must render HTML:**

```jsx
import DOMPurify from 'dompurify';

function Comment({ htmlText }) {
  const sanitized = DOMPurify.sanitize(htmlText);
  return <div dangerouslySetInnerHTML={{ __html: sanitized }} />;
}
```

### 2. CSRF (Cross-Site Request Forgery) Prevention

**Problem:** Malicious site makes requests with user's cookies

**Solution: CSRF tokens**

```javascript
// Add CSRF token to requests
apiClient.interceptors.request.use((config) => {
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;
  if (csrfToken) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});
```

### 3. Authentication Patterns

**JWT Storage:**

```javascript
// ❌ BAD - localStorage (vulnerable to XSS)
localStorage.setItem('token', jwt);

// ✅ BETTER - httpOnly cookie (not accessible to JS)
// Set by server:
Set-Cookie: token=jwt; HttpOnly; Secure; SameSite=Strict

// ✅ BEST - httpOnly cookie + short-lived access token + refresh token
// Access token (5-15 min) in memory
// Refresh token (days) in httpOnly cookie
```

**Auth flow:**

```jsx
function useAuth() {
  const [accessToken, setAccessToken] = useState(null);

  // Get access token on mount (from httpOnly cookie via API)
  useEffect(() => {
    refreshAccessToken();
  }, []);

  // Refresh before expiry
  useEffect(() => {
    const interval = setInterval(() => {
      refreshAccessToken();
    }, 14 * 60 * 1000); // Refresh every 14 minutes (token expires in 15)

    return () => clearInterval(interval);
  }, []);

  const refreshAccessToken = async () => {
    try {
      const { accessToken } = await api.refresh(); // Uses httpOnly cookie
      setAccessToken(accessToken);
    } catch (err) {
      // Refresh failed, redirect to login
      redirectToLogin();
    }
  };

  return { accessToken };
}
```

### 4. Content Security Policy (CSP)

**Prevent XSS by restricting resource sources:**

```html
<!-- In HTML meta tag or HTTP header -->
<meta
  http-equiv="Content-Security-Policy"
  content="
    default-src 'self';
    script-src 'self' 'nonce-{random}';
    style-src 'self' 'unsafe-inline';
    img-src 'self' https://cdn.example.com;
    connect-src 'self' https://api.example.com;
  "
/>
```

**Means:**
- Scripts: Only from same origin + inline with nonce
- Styles: Same origin + inline allowed
- Images: Same origin + CDN
- API calls: Same origin + api.example.com

### Security Checklist

```
✅ Sanitize user input (DOMPurify)
✅ Use HTTPS everywhere (wss:// for WebSocket)
✅ Store tokens in httpOnly cookies (not localStorage)
✅ Implement CSRF protection
✅ Set Content Security Policy
✅ Validate input on client AND server
✅ Use SameSite cookies
✅ Implement rate limiting
✅ Don't expose sensitive data in client code
✅ Use CORS properly
✅ Keep dependencies updated (npm audit)
✅ Use environment variables for secrets
```

---

## Build & Deployment

### 1. Environment Management

```javascript
// .env.development
REACT_APP_API_URL=http://localhost:3000
REACT_APP_ENV=development

// .env.production
REACT_APP_API_URL=https://api.production.com
REACT_APP_ENV=production

// Usage
const apiUrl = process.env.REACT_APP_API_URL;
```

### 2. CI/CD Pipeline

**Example (GitHub Actions):**

```yaml
name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - run: npm ci
      - run: npm run build
      - uses: aws-actions/configure-aws-credentials@v1
      - run: aws s3 sync build/ s3://my-bucket
      - run: aws cloudfront create-invalidation --distribution-id $DIST_ID
```

### 3. Feature Flags

**Pattern:**

```jsx
import { useFeatureFlag } from './featureFlags';

function Dashboard() {
  const isNewDashboardEnabled = useFeatureFlag('new-dashboard');

  if (isNewDashboardEnabled) {
    return <NewDashboard />;
  }

  return <OldDashboard />;
}

// featureFlags.js
export function useFeatureFlag(flagName) {
  // Check from API, localStorage, or environment
  const flags = useFeatureFlags();
  return flags[flagName] ?? false;
}
```

**Benefits:**
- Deploy code without activating feature
- Gradual rollout (10% users → 50% → 100%)
- A/B testing
- Quick rollback (disable flag, no redeploy)

---

## Monitoring & Observability

### 1. Error Tracking (Sentry)

```javascript
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: 'your-dsn',
  environment: process.env.REACT_APP_ENV,
  beforeSend(event, hint) {
    // Filter out errors
    if (event.exception) {
      const error = hint.originalException;
      if (error?.message?.includes('ChunkLoadError')) {
        // User on old version, ignore
        return null;
      }
    }
    return event;
  }
});

// Usage
try {
  riskyOperation();
} catch (error) {
  Sentry.captureException(error, {
    tags: { feature: 'checkout' },
    user: { id: userId }
  });
}
```

### 2. Performance Monitoring

```javascript
import { onCLS, onFID, onFCP, onLCP, onTTFB } from 'web-vitals';

function sendToAnalytics({ name, value, id }) {
  // Send to analytics service
  gtag('event', name, {
    event_category: 'Web Vitals',
    value: Math.round(name === 'CLS' ? value * 1000 : value),
    event_label: id,
    non_interaction: true
  });
}

onCLS(sendToAnalytics);
onFID(sendToAnalytics);
onFCP(sendToAnalytics);
onLCP(sendToAnalytics);
onTTFB(sendToAnalytics);
```

### 3. Analytics

```javascript
// Track page views
useEffect(() => {
  gtag('config', 'GA_MEASUREMENT_ID', {
    page_path: window.location.pathname
  });
}, [location.pathname]);

// Track events
function trackEvent(action, category, label) {
  gtag('event', action, {
    event_category: category,
    event_label: label
  });
}

// Usage
<button onClick={() => {
  trackEvent('click', 'CTA', 'Sign Up Button');
  handleSignUp();
}}>
  Sign Up
</button>
```

---

## Common System Design Questions

### Question 1: "Design a Twitter/Facebook News Feed"

**Approach:**

#### 1. Requirements Clarification
- Posts types? (text, images, videos)
- Features? (like, comment, share, infinite scroll)
- Scale? (users, posts per second)
- Real-time updates?

#### 2. High-Level Architecture

```
┌────────────────────────────────────────┐
│          Frontend Architecture         │
└────────────────────────────────────────┘

Components:
├── Feed Container
│   ├── Post List (Virtual Scrolling)
│   ├── Create Post Form
│   └── Filters/Sorting
│
├── Post Component
│   ├── Author Info
│   ├── Content (text, image, video)
│   ├── Actions (like, comment, share)
│   └── Comments Section
│
└── Infinite Scroll Manager

State Management:
├── Server State (React Query)
│   ├── Posts data
│   ├── Comments data
│   └── User data
│
└── Client State (Zustand)
    ├── Selected filters
    ├── Scroll position
    └── Draft posts

API Integration:
├── GET /feed?cursor=xyz (pagination)
├── POST /posts
├── POST /posts/:id/like
└── WebSocket for real-time updates
```

#### 3. Deep Dive: Performance

```jsx
// Virtual scrolling for large feeds
import { useInfiniteQuery } from '@tanstack/react-query';
import { FixedSizeList } from 'react-window';
import InfiniteLoader from 'react-window-infinite-loader';

function Feed() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery(
    ['feed'],
    ({ pageParam = 0 }) => fetchFeed(pageParam),
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor
    }
  );

  const posts = data?.pages.flatMap(page => page.posts) ?? [];

  const loadMoreItems = isFetchingNextPage
    ? () => {}
    : hasNextPage
    ? fetchNextPage
    : () => {};

  const isItemLoaded = (index) => index < posts.length;

  return (
    <InfiniteLoader
      isItemLoaded={isItemLoaded}
      itemCount={hasNextPage ? posts.length + 1 : posts.length}
      loadMoreItems={loadMoreItems}
    >
      {({ onItemsRendered, ref }) => (
        <FixedSizeList
          height={800}
          itemCount={posts.length}
          itemSize={200}
          onItemsRendered={onItemsRendered}
          ref={ref}
        >
          {({ index, style }) => (
            <Post post={posts[index]} style={style} />
          )}
        </FixedSizeList>
      )}
    </InfiniteLoader>
  );
}
```

#### 4. Deep Dive: Real-Time Updates

```jsx
function useFeedRealtimeUpdates() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = io('wss://api.example.com');

    socket.on('new_post', (post) => {
      // Add new post to feed
      queryClient.setQueryData(['feed'], (old) => {
        return {
          ...old,
          pages: [
            { posts: [post, ...old.pages[0].posts] },
            ...old.pages.slice(1)
          ]
        };
      });

      // Show toast notification
      toast.info('New post available');
    });

    socket.on('post_updated', ({ postId, updates }) => {
      // Update specific post
      queryClient.setQueryData(['feed'], (old) => {
        return {
          ...old,
          pages: old.pages.map(page => ({
            ...page,
            posts: page.posts.map(post =>
              post.id === postId ? { ...post, ...updates } : post
            )
          }))
        };
      });
    });

    return () => socket.disconnect();
  }, [queryClient]);
}
```

#### 5. Trade-offs Discussion

**Rendering:**
- CSR: Fast interactions, poor SEO
- SSR: Good SEO, slower interactions
- **Choice**: SSR for public feeds (SEO), CSR for logged-in (performance)

**Caching:**
- Long cache: Stale data
- Short cache: More API calls
- **Choice**: Stale-while-revalidate (instant + fresh)

**Real-time:**
- Polling: Simple, higher load
- WebSocket: Complex, real-time
- **Choice**: WebSocket for active feed, polling for background

---

### Question 2: "Design an Autocomplete/Search Component"

**Approach:**

#### 1. Requirements
- Data source? (client-side, API)
- Trigger? (on type, debounced)
- Features? (highlighting, keyboard nav, recent searches)

#### 2. Implementation

```jsx
import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { debounce } from 'lodash';

function Autocomplete({ fetchSuggestions, onSelect }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef(null);

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(handler);
  }, [query]);

  // Fetch suggestions
  const { data: suggestions = [], isLoading } = useQuery(
    ['suggestions', debouncedQuery],
    () => fetchSuggestions(debouncedQuery),
    {
      enabled: debouncedQuery.length >= 2,
      staleTime: 5 * 60 * 1000 // Cache for 5 minutes
    }
  );

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev =>
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      onSelect(suggestions[selectedIndex]);
      setIsOpen(false);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="autocomplete">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsOpen(true)}
        placeholder="Search..."
      />

      {isOpen && query.length >= 2 && (
        <ul className="suggestions">
          {isLoading && <li>Loading...</li>}
          {suggestions.map((item, index) => (
            <li
              key={item.id}
              className={index === selectedIndex ? 'selected' : ''}
              onMouseEnter={() => setSelectedIndex(index)}
              onClick={() => {
                onSelect(item);
                setIsOpen(false);
              }}
            >
              <Highlight text={item.name} query={query} />
            </li>
          ))}
          {!isLoading && suggestions.length === 0 && (
            <li>No results found</li>
          )}
        </ul>
      )}
    </div>
  );
}

// Highlight matching text
function Highlight({ text, query }) {
  const parts = text.split(new RegExp(`(${query})`, 'gi'));
  return (
    <span>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={i}>{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}
```

#### 3. Optimizations

**Debouncing:**
- Without: 10 keystrokes = 10 API calls
- With: 10 keystrokes = 1 API call (after 300ms pause)

**Caching (React Query):**
- "New Y" → fetch → cache
- "New Yo" → fetch → cache
- "New Y" again → use cache (no fetch)

**Keyboard Navigation:**
- Arrow keys to navigate
- Enter to select
- Escape to close

---

### Question 3: "Design an Image Upload Component with Preview"

#### Implementation

```jsx
function ImageUpload({ onUpload }) {
  const [preview, setPreview] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    // Validate
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);

    // Upload with progress
    try {
      setError(null);
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setProgress(percent);
        }
      });

      onUpload(response.data.url);
    } catch (err) {
      setError('Upload failed. Please try again.');
      setPreview(null);
    }
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        id="file-input"
      />

      <label htmlFor="file-input" className="upload-button">
        Select Image
      </label>

      {preview && (
        <div className="preview">
          <img src={preview} alt="Preview" />
          {progress > 0 && progress < 100 && (
            <div className="progress-bar">
              <div style={{ width: `${progress}%` }}></div>
            </div>
          )}
        </div>
      )}

      {error && <div className="error">{error}</div>}
    </div>
  );
}
```

---

## Summary: What Seniors Should Know

### Core Knowledge

```
✅ Rendering Patterns (CSR, SSR, SSG, ISR)
✅ State Management (when to use what)
✅ Performance Optimization (Core Web Vitals, code splitting, lazy loading)
✅ Caching Strategies (browser, CDN, service worker, app-level)
✅ API Integration (error handling, optimistic updates)
✅ Security (XSS, CSRF, auth, CSP)
✅ Build & Deployment (CI/CD, feature flags, environments)
✅ Monitoring (error tracking, performance, analytics)
✅ Code Organization (feature-based, atomic design)
```

### Interview Mindset

**When asked to design a system:**

1. **Clarify first** - Don't jump to solution
2. **Think out loud** - Show your thought process
3. **Start high-level** - Component structure, data flow
4. **Deep dive selectively** - Performance, caching, real-time
5. **Discuss trade-offs** - No perfect solution, explain choices
6. **Ask questions** - Engage interviewer, show collaboration

### Key Metrics to Know

- **Bundle size**: <200KB initial, <1MB total
- **FCP**: <1.8s
- **LCP**: <2.5s
- **TTI**: <3.8s
- **Connection limit**: ~10k per Node.js instance (WebSocket)
- **Cache duration**: HTML=0, CSS/JS=1yr, API=1-5min

---

**Last Updated:** 2025-12-19
**Use Case:** Senior frontend engineer system design interview preparation
