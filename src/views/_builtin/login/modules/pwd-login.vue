<script setup lang="ts">
import { computed, reactive } from 'vue';
import { useRoute } from 'vue-router';
import { loginModuleRecord } from '@/constants/app';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useFormRules, useNaiveForm } from '@/hooks/common/form';
import { useRouterPush } from '@/hooks/common/router';
import { sessionStg } from '@/utils/storage';

defineOptions({
  name: 'PwdLogin'
});

const route = useRoute();
const authStore = useAuthStore();
const { toggleLoginModule } = useRouterPush();
const { formRef, validate } = useNaiveForm();

const authProviders = (import.meta.env.VITE_AUTH_PROVIDERS ?? 'password')
  .split(',')
  .map(item => item.trim())
  .filter(Boolean);

const showPasswordLogin = !authProviders.includes('oidc') || authProviders.includes('password');
const showOidcLogin = authProviders.includes('oidc');

interface FormModel {
  userName: string;
  password: string;
}

const model: FormModel = reactive({
  userName: 'Soybean',
  password: '123456'
});

const rules = computed<Record<keyof FormModel, App.Global.FormRule[]>>(() => {
  // inside computed to make locale reactive, if not apply i18n, you can define it without computed
  const { formRules } = useFormRules();

  return {
    userName: formRules.userName,
    password: formRules.pwd
  };
});

async function handleSubmit() {
  await validate();
  await authStore.login(model.userName, model.password);
}

async function handleOidcLogin() {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '';
  const serviceBase = import.meta.env.VITE_SERVICE_BASE_URL.replace(/\/+$/, '');
  const authorizePath = (import.meta.env.VITE_OIDC_AUTHORIZE_URL ?? '/auth/oidc/authorize').replace(/^\/+/, '');

  sessionStg.set('oidcRedirect', redirect);

  window.location.href = `${serviceBase}/${authorizePath}?redirect=${encodeURIComponent(redirect)}`;
}

</script>

<template>
  <NForm ref="formRef" :model="model" :rules="rules" size="large" :show-label="false" @keyup.enter="handleSubmit">
    <template v-if="showPasswordLogin">
      <NFormItem path="userName">
        <NInput v-model:value="model.userName" :placeholder="$t('page.login.common.userNamePlaceholder')" />
      </NFormItem>
      <NFormItem path="password">
        <NInput
          v-model:value="model.password"
          type="password"
          show-password-on="click"
          :placeholder="$t('page.login.common.passwordPlaceholder')"
        />
      </NFormItem>
    </template>
    <NSpace vertical :size="24">
      <template v-if="showPasswordLogin">
        <div class="flex-y-center justify-between">
          <NCheckbox>{{ $t('page.login.pwdLogin.rememberMe') }}</NCheckbox>
          <NButton quaternary @click="toggleLoginModule('reset-pwd')">
            {{ $t('page.login.pwdLogin.forgetPassword') }}
          </NButton>
        </div>
        <NButton type="primary" size="large" round block :loading="authStore.loginLoading" @click="handleSubmit">
          {{ $t('common.confirm') }}
        </NButton>
        <div class="flex-y-center justify-between gap-12px">
          <NButton class="flex-1" block @click="toggleLoginModule('code-login')">
            {{ $t(loginModuleRecord['code-login']) }}
          </NButton>
          <NButton class="flex-1" block @click="toggleLoginModule('register')">
            {{ $t(loginModuleRecord.register) }}
          </NButton>
        </div>
      </template>
      <NDivider v-if="showPasswordLogin && showOidcLogin" class="text-14px text-#666 !m-0">
        {{ $t('page.login.pwdLogin.otherLoginMode') }}
      </NDivider>
      <NButton v-if="showOidcLogin" type="primary" size="large" round block @click="handleOidcLogin">
        {{ $t('page.login.pwdLogin.pocketIdLogin') }}
      </NButton>
    </NSpace>
  </NForm>
</template>

<style scoped></style>
