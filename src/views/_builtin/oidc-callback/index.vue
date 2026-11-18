<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useRouterPush } from '@/hooks/common/router';
import { sessionStg } from '@/utils/storage';

defineOptions({
  name: 'OidcCallback'
});

const route = useRoute();
const authStore = useAuthStore();
const { toLogin } = useRouterPush(false);

const failed = ref(false);

onMounted(async () => {
  const { code, state } = route.query;

  const redirect = sessionStg.get('oidcRedirect') ?? '';
  sessionStg.remove('oidcRedirect');

  if (typeof code !== 'string') {
    failed.value = true;
    return;
  }

  await authStore.loginByOidc(code, typeof state === 'string' ? state : '', redirect);

  if (!authStore.isLogin) {
    failed.value = true;
  }
});

function handleBackToLogin() {
  toLogin('pwd-login', '/');
}
</script>

<template>
  <div class="min-h-screen flex-col-center gap-16px px-24px">
    <NSpin v-if="!failed" size="large" />
    <template v-else>
      <NResult status="error" :title="$t('page.oidcCallback.failed')" />
      <NButton type="primary" @click="handleBackToLogin">{{ $t('page.login.common.back') }}</NButton>
    </template>
  </div>
</template>

<style scoped></style>