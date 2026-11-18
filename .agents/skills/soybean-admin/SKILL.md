---
name: soybean-admin
description: "SoybeanAdmin 前端开发技能：Vue 3 + Vite 8 + TypeScript + Pinia + Naive UI + UnoCSS 的 pnpm monorepo 中后台模板。当目标是 SoybeanAdmin 或同源模板（src/router/elegant 自动路由、packages/{axios,hooks,utils} 工作区包）时使用：新增页面/菜单、写中文文案、调用后端接口、表格与表单 hooks、主题与权限、提交代码。不要用于非 SoybeanAdmin 前端项目。"
---

# SoybeanAdmin 开发指南

## 项目事实

- pnpm monorepo：`src` 为主应用，`packages/*` 为可复用包（`@sa/axios`、`@sa/hooks`、`@sa/utils`、`@sa/color`、`@sa/materials`、`@sa/scripts`、`@sa/uno-preset`）。
- 技术栈：Vue 3.5、Vite 8（`vp` / vite-plus）、TypeScript（tsgo 桥接 + `vue-tsc`）、Pinia、Naive UI、UnoCSS、vue-router 5。
- 路由由 elegant-router 根据 `src/views` 目录自动生成；`src/router/elegant/{routes,imports,transform}.ts` 与 `src/typings/elegant-router.d.ts` 都是生成文件。
- 组件通过 unplugin-vue-components 自动注册：`src/components` 下的组件、Naive UI 组件在模板里直接使用，无需 import（如 `<NButton>`、`<AppProvider>`）。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 测试环境启动（读 `.env.test`），同时重新生成路由 |
| `pnpm dev:prod` | 生产模式启动（读 `.env.prod`） |
| `pnpm build` / `pnpm build:test` | 生产 / 测试构建 |
| `pnpm typecheck` | `vue-tsc --noEmit`，全量类型检查 |
| `pnpm lint` | `vp lint --fix` + `eslint --fix .` |
| `pnpm fmt` | `vp fmt` 格式化 |
| `pnpm gen-route` | 手动生成路由 |
| `pnpm commit` / `pnpm commit:zh` | 交互式生成 Conventional Commit |

工作区要求 Node >= 20.19、pnpm >= 10.5。

## 关键约定

- 文案统一写在 `src/locales/langs/zh-cn.ts`，通过 `$t('分组.键')` 使用。
- `App.I18n.Schema` 由该文件反向推导：`type Schema = typeof import('@/locales/langs/zh-cn')['default']`。
- `zh-cn.ts` 顶部的 `route` 段是 `Record<Exclude<RouteKey, 'root' | 'not-found'>, string>`，新增页面必须补菜单标题，否则 typecheck 不通过。
- `$t()` 的 key 受 `App.I18n.I18nKey` 类型校验。
- 密码规则为 `REG_PWD = /^\S{6,32}$/`（`src/constants/reg.ts`）：6-32 位、不含空白字符；登录页只校验必填。

## 新增页面与菜单

1. 建目录：`src/views/<菜单>/index.vue`，页面内子组件放 `src/views/<菜单>/modules/`。
2. `pnpm dev` 启动后 elegant-router 自动生成路由与类型。
3. 在生成的 `src/router/elegant/routes.ts` 里给对应路由的 `meta` 补 `icon`、`order`（需要权限时补 `roles`）。再次生成会保留手写的 `meta` 字段。
4. 在 `src/locales/langs/zh-cn.ts` 的 `route` 段补菜单标题，例如 `manage_user: '用户管理'`。
5. 运行 `pnpm typecheck` 确认。

命名约定：路由名用下划线表示层级，`manage_user` 对应 `src/views/manage/user/index.vue`；页面内组件放在同目录 `modules/` 下。

自定义路由（不来自目录扫描）写在 `src/router/routes/index.ts` 的 `customRoutes`。

## 文案编写

- 一律使用 `$t('分组.键')`，不要写死中文；新 key 只加在 `zh-cn.ts`。
- 分组约定：`common.*` 通用、`page.<页面>.*` 页面文案、`form.*` 表单校验、`route.*` 菜单标题、`theme.*` 主题抽屉。
- 插值写成 `{name}`，调用 `$t('page.home.greeting', { userName })`。
- 动态 key（如常量映射）也必须能推导出 `App.I18n.I18nKey`，否则用 `as` 收敛或在常量里声明类型。

## 接口请求

- API 定义在 `src/service/api/<模块>.ts`，新增后在 `src/service/api/index.ts` 追加 `export *`。
- 使用 `src/service/request/index.ts` 导出的 `request`（`createFlatRequest`），成功码来自 `.env` 的 `VITE_SERVICE_SUCCESS_CODE`，`transform` 已返回 `response.data.data`。
- 返回类型写在 `src/typings/api/<模块>.d.ts` 的 `Api.<模块>` 命名空间。

```ts
import { request } from '../request';

export function fetchThingList(params: Api.Thing.SearchParams) {
  return request<Api.Thing.List>({
    url: '/thing/list',
    method: 'post',
    data: params
  });
}
```

- 其他后端地址用 `demoRequest`（读取 `.env` 的 `VITE_OTHER_SERVICE_BASE_URL`）。
- 401 / 登出 / token 刷新逻辑在 `src/service/request/index.ts`，由 `.env` 中的 `VITE_SERVICE_LOGOUT_CODES`、`VITE_SERVICE_MODAL_LOGOUT_CODES`、`VITE_SERVICE_EXPIRED_TOKEN_CODES` 控制。

## 表格与表单

表格 hooks 分两层，按需求选择：

- `useTable`（`packages/hooks/src/use-table.ts`，由 `@sa/hooks` 导出）：底层实现，不依赖 Naive UI。必须自行传入 `api`、`transform`、`columns`、`getColumnChecks`、`getColumns`，返回 `data`、`columns`、`columnChecks`、`loading`、`empty`、`getData`、`reloadColumns` 等。非 Naive 表格或需要自定义列逻辑时用它。
- `useNaiveTable`（`src/hooks/common/table.ts`）：在 `useTable` 外再包一层 Naive UI 列检查与 `scrollX` 计算，不分页。
- `useNaivePaginatedTable`：分页版，额外接管 `pagination`、`mobilePagination`、`getDataByPage`，page/pageSize 变化时自动重新请求。
- `useTableOperate(data, idKey, getData)`：抽屉与增删改状态，返回 `drawerVisible`、`operateType`、`editingData`、`handleAdd`、`handleEdit`、`checkedRowKeys`、`onDeleted`、`onBatchDeleted`。

`defaultTransform(response)` 把 `Api.Common.PaginatingQueryRecord` 的 `{ records, current, size, total }` 转成分页 hook 需要的结构。

分页表格常用写法：

```ts
const { columns, columnChecks, data, loading, getData, getDataByPage, mobilePagination } =
  useNaivePaginatedTable({
    api: () => fetchThingList(searchParams.value),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.value.current = params.page;
      searchParams.value.size = params.pageSize;
    },
    columns: () => [
      { type: 'selection', align: 'center', width: 48 },
      { key: 'name', title: $t('page.thing.name'), minWidth: 120 }
    ]
  });
```

- `useNaiveTable`（不分页）与 `useNaivePaginatedTable`（分页，自动监听 page/pageSize）都返回 `scrollX`（等于所有列宽之和），绑定到 `NDataTable` 的 `:scroll-x`。
- 列必须给 `width` 或 `minWidth`；操作列按按钮数量留足宽度，不要用 `fixed` 裁剪内容。
- 增删改查的状态用 `useTableOperate`（返回 `handleAdd`、`handleEdit`、`checkedRowKeys` 等）。
- 表单用 `useNaiveForm()` 拿 `formRef` / `validate` / `restoreValidation`；校验规则用 `useFormRules()` 的 `formRules`、`patternRules`、`createConfirmPwdRule`。
- 页面布局常用 `flex-col-stretch sm:flex-1-hidden`，表格高度绑定 `:flex-height="!appStore.isMobile"`。

## 核心 API 速查

### hooks

- `@sa/hooks`（`packages/hooks/src`）：`useBoolean`、`useLoading`、`useCountDown`、`useContext`、`useSvgIconRender`、`useTable`
- `src/hooks/common`：
  - `table.ts`：`useNaiveTable`、`useNaivePaginatedTable`、`useTableOperate`、`defaultTransform`、`isTableColumnHasKey`
  - `form.ts`：`useFormRules`（`formRules`、`patternRules`、`createRequiredRule`、`createConfirmPwdRule`）、`useNaiveForm`
  - `echarts.ts`：`useEcharts`、`ECOption`
  - `icon.ts`：`useSvgIcon`
  - `router.ts`：`useRouterPush`
- `src/hooks/business`：
  - `auth.ts`：`useAuth().hasAuth(codes)`
  - `captcha.ts`：`useCaptcha`

### 组件（自动注册，无需 import）

- `advanced`：`TableColumnSetting`、`TableHeaderOperation`
- `custom`：`BetterScroll`、`ButtonIcon`、`CountTo`、`LookForward`、`SoybeanAvatar`、`SvgIcon`、`WaveBg`
- `common`：`AppProvider`、`DarkModeContainer`、`ExceptionBase`、`FullScreen`、`IconTooltip`、`MenuToggler`、`PinToggler`、`ReloadButton`、`SystemLogo`、`ThemeSchemaSwitch`

### utils

- `storage.ts`：`localStg`、`sessionStg`、`localforage`
- `common.ts`：`transformRecordToOption`、`translateOptions`、`toggleHtmlClass`
- `icon.ts`：`getLocalIcons`
- `service.ts`：`createServiceConfig`、`getServiceBaseURL`
- `agent.ts`：`isPC`

### 启动顺序

`src/main.ts`：`setupLoading` → `setupNProgress` → `setupIconifyOffline` → `setupDayjs` → `setupStore` → `setupRouter` → `setupI18n` → `setupAppVersionNotification`（实现位于 `src/plugins`）

## 主题

- 默认主题在 `src/theme/settings.ts`；运行时由 `useThemeStore()` 提供，生产环境持久化到 localStorage（`defu` 合并默认值）。
- 新增主题开关需同时改：`App.Theme.ThemeSetting` 类型、`themeSettings` 默认值、`src/layouts/modules/theme-drawer` 中的 UI、`zh-cn.ts` 对应文案。
- `src/theme/preset/*.json` 是内置主题预设，可用于整体切换风格。
- 主题色令牌与 Naive UI overrides 在 `src/theme/{vars,shared,preset}`。

## 权限

- 路由模式由 `.env` 的 `VITE_AUTH_ROUTE_MODE`（`static` / `dynamic`）决定。
- 静态模式通过 `meta.roles` 控制菜单与访问，超级角色为 `VITE_STATIC_SUPER_ROLE`。
- 登录态与用户信息在 `src/store/modules/auth`，token 存 `localStg`（`src/utils/storage.ts`）。

## 提交

- Conventional Commits，`type` 与 `scope` 必填；scope 取 `projects`、`packages`、`components`、`hooks`、`utils`、`types`、`styles`、`deps`、`release`、`other`。
- 提交信息使用中文（维护者偏好），subject 简洁说明改动，正文解释原因。
- 提交前运行 `pnpm typecheck`；改动模板或样式时再跑一次 `pnpm dev` 目视检查。

