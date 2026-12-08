/**
 * qrcode 演示代码片段
 * 每个片段为可直接运行的完整示例（含 template / script / style）
 */

/** 基础用法 */
const basic = `
<template>
    <ux-qrcode text="https://x.uviewpro.cn" @complete="onComplete" @error="onError" />
    <text v-if="info != ''">{{ info }}</text>
</template>

<script setup lang="ts">
const info = ref<string>('');

// 首帧绘制成功后回传 png 的 base64 dataURL，只触发一次
function onComplete(image: string): void {
    if (image == '') return;
    info.value = 'dataURL 长度 ' + image.length.toString();
}

// 内容为空、超出容量或画布不可用时触发
function onError(errMsg: string): void {
    uni.showToast({ title: errMsg, icon: 'none' });
}
</script>
`;

/** 自定义尺寸 */
const size = `
<template>
    <view class="qrcode-row">
        <view class="qrcode-col">
            <ux-qrcode :size="88" text="https://x.uviewpro.cn" />
            <text class="qrcode-label">88px</text>
        </view>
        <view class="qrcode-col">
            <ux-qrcode :size="104" text="https://x.uviewpro.cn" />
            <text class="qrcode-label">104px</text>
        </view>
        <view class="qrcode-col">
            <ux-qrcode :size="120" text="https://x.uviewpro.cn" />
            <text class="qrcode-label">120px</text>
        </view>
    </view>
</template>

<script setup lang="ts">
// size 支持数字（px）与带单位字符串（如 '12rem'），静区宽度计入 size
</script>

<style lang="scss">
.qrcode-row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: center;
}

.qrcode-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-left: 6px;
    margin-right: 6px;
}

.qrcode-label {
    margin-top: 8px;
    font-size: 12px;
    color: #909399;
}
</style>
`;

/** 颜色与形状 */
const shape = `
<template>
    <view class="qrcode-row">
        <ux-qrcode
            :size="132"
            text="https://x.uviewpro.cn"
            color="#2979ff"
            bg-color="#f4f6fb"
            dot-shape="circle"
            eye-shape="round"
        />
        <ux-qrcode
            :size="132"
            text="https://x.uviewpro.cn"
            color="#fa3534"
            dot-shape="square"
            eye-shape="circle"
        />
    </view>
</template>

<script setup lang="ts">
// color 同时作用于数据点与定位符；bg-color 是背景与静区颜色，也是导出图底色
// dot-shape：square 直角 | circle 正圆；eye-shape：square 直角 | circle 正圆 | round 圆角方
</script>

<style lang="scss">
.qrcode-row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
}
</style>
`;

/** 中心 logo */
const logo = `
<template>
    <ux-qrcode
        :size="200"
        text="https://x.uviewpro.cn"
        logo="/static/logo.png"
        :logo-width="44"
        :logo-height="44"
        error-level="Q"
    />
</template>

<script setup lang="ts">
// logo 覆盖中心区域，务必搭配 error-level="Q" 及以上，否则遮挡过多会扫不出来
</script>
`;

/** 纠错等级 */
const errorLevel = `
<template>
    <view class="qrcode-row">
        <ux-qrcode :size="72" text="https://x.uviewpro.cn" error-level="L" />
        <ux-qrcode :size="72" text="https://x.uviewpro.cn" error-level="M" />
        <ux-qrcode :size="72" text="https://x.uviewpro.cn" error-level="Q" />
        <ux-qrcode :size="72" text="https://x.uviewpro.cn" error-level="H" />
    </view>
</template>

<script setup lang="ts">
// 容错率越高越抗污损，但同样内容需要的模块数更多（二维码更密）
// L 约 7%、M 约 15%、Q 约 25%、H 约 30%
</script>
`;

/** 静区宽度 */
const padding = `
<template>
    <view class="qrcode-row">
        <ux-qrcode :size="96" :padding="0" text="https://x.uviewpro.cn" />
        <ux-qrcode :size="96" :padding="8" text="https://x.uviewpro.cn" />
        <ux-qrcode :size="96" :padding="24" text="https://x.uviewpro.cn" />
    </view>
</template>

<script setup lang="ts">
// padding 是二维码四周的静区（空白边），计入 size 内：静区越大，可绘制区域越小
</script>
`;

/** 状态覆盖层 */
const status = `
<template>
    <ux-qrcode
        ref="statusRef"
        :size="180"
        :show-status="expired"
        text="https://x.uviewpro.cn"
    >
        <template #status>
            <view class="qrcode-status">
                <text class="qrcode-status__text">二维码已失效</text>
                <ux-button size="small" type="primary" @click="onRefresh">刷新</ux-button>
            </view>
        </template>
    </ux-qrcode>
</template>

<script setup lang="ts">
const expired = ref<boolean>(true);
const statusRef = ref<any>(null);

function onRefresh(): void {
    expired.value = false;
    // 内容更新后强制重绘
    statusRef.value?.refresh();
}
</script>

<style lang="scss">
.qrcode-status {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.qrcode-status__text {
    margin-bottom: 10px;
    font-size: 14px;
    color: #606266;
}
</style>
`;

/** 实例方法 */
const methods = `
<template>
    <ux-qrcode ref="qrcodeRef" :size="180" text="https://x.uviewpro.cn" />
    <view class="qrcode-actions">
        <ux-button size="small" type="primary" @click="onExport">导出</ux-button>
        <ux-button size="small" @click="onRefresh">刷新</ux-button>
    </view>
    <image v-if="preview != ''" :src="preview" mode="widthFix" />
</template>

<script setup lang="ts">
const qrcodeRef = ref<any>(null);
const preview = ref<string>('');

// toDataURL 取当前画布的 png base64 dataURL
function onExport(): void {
    const image = qrcodeRef.value?.toDataURL() ?? '';
    if (image == '') {
        uni.showToast({ title: '画布尚未就绪', icon: 'none' });
        return;
    }
    preview.value = image;
}

// refresh 先重测布局再重绘，尺寸变化后调用
function onRefresh(): void {
    qrcodeRef.value?.refresh();
}
</script>
`;

/** 动态内容 */
const dynamic = `
<template>
    <ux-input v-model="content" placeholder="输入要生成二维码的内容" border />
    <view class="qrcode-center">
        <ux-qrcode :size="180" :text="content" />
    </view>
</template>

<script setup lang="ts">
// text 变化会自动重绘；内容为空时铺底色并触发 error 事件
const content = ref<string>('https://x.uviewpro.cn');
</script>

<style lang="scss">
.qrcode-center {
    display: flex;
    flex-direction: row;
    justify-content: center;
    margin-top: 12px;
}
</style>
`;

export const codes = {
    basic,
    size,
    shape,
    logo,
    errorLevel,
    padding,
    status,
    methods,
    dynamic
};
