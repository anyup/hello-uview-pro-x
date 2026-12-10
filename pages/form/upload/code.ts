/**
 * upload 演示代码片段
 * 每个片段为可直接运行的完整示例（含 template / script）
 * 说明：v-model 是唯一数据源（UploadFile[]），组件内部不弹任何提示，限制与失败一律通过事件回传
 */

/** 选择与自动上传 */
const basic = `
<template>
    <!-- 传 action：选完即串行上传 -->
    <ux-upload
        v-model="files"
        action="https://httpbin.org/post"
        :max-count="6"
        upload-text="上传图片"
        @change="onChange"
    />

    <!-- 不传 action：只选择，不发请求；上传交给业务自己的接口 -->
    <ux-upload
        v-model="pickFiles"
        :max-count="3"
        @change="onPickChange"
    />
</template>

<script setup lang="ts">
import type { UploadFile } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);
const pickFiles = ref<UploadFile[]>([]);

// action 非空且 auto-upload 为 true（默认）时，选完即串行上传；进度与结果走 change / success / fail
function onChange(list: UploadFile[]): void {
    console.log('文件数', list.length);
}

// 不传 action 时 upload / uploadBatch 直接返回，列表只由选择与删除驱动
function onPickChange(list: UploadFile[]): void {
    console.log('当前文件数', list.length);
}
</script>
`;

/** 网格与列表 */
const mode = `
<template>
    <ux-subsection :list="modeOptions" :current="modeIndex" @change="onModeSelect" />
    <ux-switch v-model="shapeCircle" />
    <ux-switch v-model="modeFill" />

    <ux-upload
        v-model="files"
        :mode="modeValue"
        :width="88"
        :height="88"
        :image-mode="imageModeValue"
        :image-shape="imageShapeValue"
        accept="media"
        action="https://httpbin.org/post"
        :max-count="4"
        :show-file-name="true"
        :show-file-size="true"
    />
</template>

<script setup lang="ts">
import type { ImageShape, ImgMode, SubsectionListItem, UploadFile, UploadMode } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);
const modeIndex = ref<number>(0);
const shapeCircle = ref<boolean>(false);
const modeFill = ref<boolean>(true);

const modeOptions: SubsectionListItem[] = [{ name: '网格' }, { name: '列表' }];

// mode 决定容器：grid 是等宽缩略图网格，list 是「缩略图 + 文件名/大小 + 进度」的行列表
const modeValue = computed((): UploadMode => (modeIndex.value === 0 ? 'grid' : 'list'));

// image-shape 切圆形缩略图与添加格；image-mode 控制裁剪，aspectFill 裁满、aspectFit 留边
const imageShapeValue = computed((): ImageShape => (shapeCircle.value ? 'circle' : 'square'));
const imageModeValue = computed((): ImgMode => (modeFill.value ? 'aspectFill' : 'aspectFit'));

function onModeSelect(index: number): void {
    modeIndex.value = index;
}
</script>
`;

/** 显示项 */
const displayItems = `
<template>
    <ux-switch v-model="showFileName" />
    <ux-switch v-model="showFileSize" />
    <ux-switch v-model="showProgress" />

    <!-- 列表里预置了上传中项：组件会视为上传中，故关闭内置添加入口，只做展示 -->
    <ux-upload
        v-model="files"
        mode="list"
        accept="media"
        :max-count="4"
        :show-add="false"
        :show-file-name="showFileName"
        :show-file-size="showFileSize"
        :show-progress="showProgress"
    />
</template>

<script setup lang="ts">
import type { UploadFile } from '@/uni_modules/uview-pro-x';

// 三个开关只作用于 list 形态：grid 不显示文件名、大小与进度条
const showFileName = ref<boolean>(true);
const showFileSize = ref<boolean>(true);
const showProgress = ref<boolean>(true);

// 预置成功图片与上传中项，切换开关即可观察行内信息变化；
// 上传中项会让组件处于“上传中”状态（choose / addFiles 直接返回），静态展示时关闭内置入口
const files = ref<UploadFile[]>([
    { url: '', name: 'photo.png', size: 204800, type: 'image', status: 'success', percent: 100 },
    { url: '', name: 'report.pdf', size: 524288, type: 'file', status: 'uploading', percent: 46 }
]);
</script>
`;

/** 点击预览 */
const preview = `
<template>
    <ux-switch v-model="showPreview" />

    <ux-upload
        v-model="files"
        :preview="showPreview"
        :max-count="2"
        @preview="onPreview"
    />
</template>

<script setup lang="ts">
import type { UploadFile } from '@/uni_modules/uview-pro-x';

const showPreview = ref<boolean>(true);

const files = ref<UploadFile[]>([
    { url: 'https://example.com/cover.png', name: 'cover.png', size: 204800, type: 'image', status: 'success', percent: 100 }
]);

// preview 只控制内置预览弹层；关掉后点击仍会派发 preview 事件，由业务自己跳大图或播放视频
function onPreview(file: UploadFile, index: number): void {
    console.log('点击预览', file.name);
}
</script>
`;

/** 删除与禁用 */
const deleteDisabled = `
<template>
    <ux-switch v-model="showDeletable" />

    <ux-upload
        v-model="files"
        mode="list"
        accept="media"
        :max-count="4"
        :show-file-size="true"
        :deletable="showDeletable"
        :before-remove="beforeRemove"
        @remove="onRemove"
    />

    <!-- 整块禁用：添加格消失，不能选也不能删，预览仍可用 -->
    <ux-upload
        v-model="readonlyFiles"
        mode="list"
        :disabled="true"
        :deletable="false"
        :show-file-size="true"
    />
</template>

<script setup lang="ts">
import type { UploadFile } from '@/uni_modules/uview-pro-x';

const showDeletable = ref<boolean>(true);

const files = ref<UploadFile[]>([
    { url: '', name: 'draft.docx', size: 102400, type: 'file', status: 'success', percent: 100 }
]);

const readonlyFiles = ref<UploadFile[]>([
    { url: '', name: 'contract.pdf', size: 184320, type: 'file', status: 'success', percent: 100 }
]);

// before-remove 返回 false 取消本次删除（上传中的项始终不显示删除按钮）
function beforeRemove(file: UploadFile, index: number): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        uni.showModal({
            title: '确认删除',
            content: '删除后需要重新上传，确定删除吗？',
            success: (res) => {
                resolve(res.confirm);
            },
            fail: () => {
                resolve(false);
            }
        });
    });
}

function onRemove(file: UploadFile, index: number): void {
    console.log('已删除', file.name);
}
</script>
`;

/** 选择类型 */
const accept = `
<template>
    <ux-subsection :list="acceptOptions" :current="acceptIndex" @change="onAcceptSelect" />
    <ux-switch v-model="showMultiple" />

    <ux-upload
        v-model="files"
        :accept="acceptValue"
        :multiple="showMultiple"
        action="https://httpbin.org/post"
        :max-count="6"
        @change="onChange"
    />
</template>

<script setup lang="ts">
import type { SubsectionListItem, UploadAccept, UploadFile } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);
const acceptIndex = ref<number>(0);
const showMultiple = ref<boolean>(true);

const acceptOptions: SubsectionListItem[] = [
    { name: '图片' },
    { name: '媒体' },
    { name: '视频' },
    { name: '文件' },
    { name: '任意' }
];

// accept 决定选择器：image / video 单类型，media 一次混选图片与视频，file / all 走文件选择
const acceptValue = computed((): UploadAccept => {
    if (acceptIndex.value === 1) return 'media';
    if (acceptIndex.value === 2) return 'video';
    if (acceptIndex.value === 3) return 'file';
    if (acceptIndex.value === 4) return 'all';
    return 'image';
});

function onAcceptSelect(index: number): void {
    acceptIndex.value = index;
}

// multiple 关闭后每次只能选 1 个
function onChange(list: UploadFile[]): void {
    console.log('文件数', list.length);
}
</script>
`;

/** 选择来源与规格 */
const sourceSpec = `
<template>
    <ux-switch v-model="albumOnly" />
    <ux-switch v-model="compressedOnly" />

    <ux-upload
        v-model="files"
        accept="media"
        action="https://httpbin.org/post"
        :max-count="3"
        :source-type="sourceTypeValue"
        :size-type="sizeTypeValue"
        camera="front"
        :max-duration="15"
        @change="onChange"
    />
</template>

<script setup lang="ts">
import type { UploadFile, UploadSizeType, UploadSourceType } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);
const albumOnly = ref<boolean>(false);
const compressedOnly = ref<boolean>(false);

// source-type 决定从相册还是相机取；关掉相机后不再出现拍摄入口
const sourceTypeValue = computed((): UploadSourceType[] => {
    return albumOnly.value ? ['album'] : ['album', 'camera'];
});

// size-type 决定图片原图或压缩图；compressed 仅对 chooseImage 生效
const sizeTypeValue = computed((): UploadSizeType[] => {
    return compressedOnly.value ? ['compressed'] : ['original', 'compressed'];
});

// camera / max-duration 只对视频生效：本例固定前置摄像头、最长 15 秒
function onChange(list: UploadFile[]): void {
    console.log('文件数', list.length);
}
</script>
`;

/** 数量与格式限制 */
const limit = `
<template>
    <ux-upload
        v-model="files"
        action="https://httpbin.org/post"
        :max-count="3"
        :max-size="1024 * 1024"
        :limit-type="imageTypes"
        @reject="onReject"
        @choose-fail="onChooseFail"
    />
</template>

<script setup lang="ts">
import type { UploadFile, UploadRejectReason } from '@/uni_modules/uview-pro-x';

const imageTypes: string[] = ['jpg', 'jpeg', 'png'];
const files = ref<UploadFile[]>([]);

// max-size 单位 byte（本例 1MB，0 表示不限）；limit-type 为空数组表示不限后缀
// 超限文件不会进入列表，reason 区分 size（超大小）/ type（后缀不合规）/ count（超数量）
function onReject(list: UploadFile[], reason: UploadRejectReason): void {
    if (reason === 'size') uni.showToast({ title: '文件超过 1MB', icon: 'none' });
    else if (reason === 'type') uni.showToast({ title: '只允许 jpg / png', icon: 'none' });
    else uni.showToast({ title: '最多 3 个', icon: 'none' });
}

// 用户取消（errCode 1101001）组件内已静默，这里只拿到真失败
function onChooseFail(message: string): void {
    uni.showToast({ title: message, icon: 'none' });
}
</script>
`;

/** 手动上传与实例方法 */
const manual = `
<template>
    <ux-upload
        ref="uploadRef"
        v-model="files"
        name="avatar"
        action="https://httpbin.org/post"
        :auto-upload="false"
        :header="header"
        :form-data="formData"
        :before-upload="beforeUpload"
        @progress="onProgress"
        @success="onSuccess"
        @fail="onFail"
    />

    <ux-row :gutter="8">
        <ux-col :span="4">
            <ux-button size="small" @click="onChoose">选择文件</ux-button>
        </ux-col>
        <ux-col :span="4">
            <ux-button size="small" type="primary" @click="onUploadBatch">批量上传</ux-button>
        </ux-col>
        <ux-col :span="4">
            <ux-button size="small" @click="onUploadFirst">上传首个</ux-button>
        </ux-col>
    </ux-row>
    <ux-row :gutter="8">
        <ux-col :span="4">
            <ux-button size="small" @click="onRemoveFirst">删除首个</ux-button>
        </ux-col>
        <ux-col :span="4">
            <ux-button size="small" @click="onAddFiles">追加示例</ux-button>
        </ux-col>
        <ux-col :span="4">
            <ux-button size="small" @click="onClear">清空</ux-button>
        </ux-col>
    </ux-row>
</template>

<script setup lang="ts">
import type { JsonObject, UploadFile } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);
const uploadRef = ref<any | null>(null);

// TS 侧对象类型统一 JsonObject：用对象字面量 + as，不用 new + set
const header = { 'X-Demo-Token': 'uview-pro-x' } as JsonObject;
const formData = { scene: 'demo' } as JsonObject;

// 关掉 auto-upload 后，选择只进列表不发请求；name 自定义为 avatar 便于核对请求字段
function onChoose(): void {
    uploadRef.value?.choose();
}

function onUploadBatch(): void {
    uploadRef.value?.uploadBatch();
}

// 单文件上传：只处理下标 0，其余流程与批量一致
function onUploadFirst(): void {
    uploadRef.value?.upload(0);
}

function onRemoveFirst(): void {
    uploadRef.value?.remove(0);
}

// 外部注入：同样走 max-count / max-size / limit-type 过滤，不自动上传
function onAddFiles(): void {
    const file: UploadFile = { url: '', name: 'imported.pdf', size: 51200, type: 'file', status: 'success', percent: 100 };
    const list: UploadFile[] = [file];
    uploadRef.value?.addFiles(list);
}

function onClear(): void {
    uploadRef.value?.clear();
}

// 返回 false 跳过该文件：既不置状态也不发请求（示例：小于 100KB 跳过）
function beforeUpload(file: UploadFile, index: number): boolean {
    return file.size >= 100 * 1024;
}

function onProgress(file: UploadFile, percent: number): void {
    console.log(file.name, percent);
}

// 成功回显：httpbin 会原样回显字段名 / 表单 / 请求头，用于核对 name、formData、header 是否真的发出
function onSuccess(file: UploadFile, index: number): void {
    const resp = (file.response ?? '').toLowerCase();
    console.log(file.name, resp.indexOf('"avatar"') >= 0, resp.indexOf('"scene"') >= 0);
}

// 失败时 file.error 是请求库 HttpError 的 message
function onFail(file: UploadFile, index: number): void {
    uni.showToast({ title: file.error ?? '上传失败', icon: 'none' });
}
</script>
`;

/** 失败与重试 */
const fail = `
<template>
    <ux-upload
        v-model="files"
        action="https://httpbin.org/status/500"
        :max-count="2"
        @fail="onFail"
    />
</template>

<script setup lang="ts">
import type { UploadFile } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);

// 失败后文件为 failed 状态：点失败遮罩会调用 upload(index) 重新上传，组件不会自动重试
function onFail(file: UploadFile, index: number): void {
    console.log('上传失败', file.error ?? '');
}
</script>
`;

/** 自定义入口与文件项 */
const slot = `
<template>
    <!-- add 插槽只替换内置添加格内容，点击仍走内置 choose() -->
    <ux-upload v-model="files" action="https://httpbin.org/post" :max-count="2">
        <template #add>
            <view class="slot-btn">
                <ux-icon name="plus" size="18" color="primary" />
                <text class="slot-text">选择图片</text>
            </view>
        </template>
    </ux-upload>

    <!-- show-add=false：不渲染内置入口，由外部按钮调 choose() -->
    <ux-upload
        ref="uploadRef"
        v-model="pickerFiles"
        action="https://httpbin.org/post"
        :show-add="false"
        :max-count="4"
    />
    <ux-button size="small" type="primary" @click="onChoose">选择文件</ux-button>

    <!-- file 插槽：整行自绘，删除与重试调实例方法；预置上传中项时关闭内置添加行 -->
    <ux-upload
        ref="customRef"
        v-model="customFiles"
        mode="list"
        accept="media"
        action="https://httpbin.org/post"
        :show-add="false"
        :max-count="3"
    >
        <template #file="{ item, index }">
            <view class="file-row">
                <text class="file-name">{{ item.name }}</text>
                <view class="file-btn" @click.stop="onRetry(index)">
                    <ux-icon name="reload" size="16" color="error" />
                </view>
                <view class="file-btn" @click.stop="onRemove(index)">
                    <ux-icon name="close" size="14" color="info" />
                </view>
            </view>
        </template>
    </ux-upload>
</template>

<script setup lang="ts">
import type { UploadFile } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);
const pickerFiles = ref<UploadFile[]>([]);
const customFiles = ref<UploadFile[]>([]);
const uploadRef = ref<any | null>(null);
const customRef = ref<any | null>(null);

function onChoose(): void {
    uploadRef.value?.choose();
}

// 插槽只负责渲染：删除与重试走实例方法，内部仍走 deletable / beforeRemove 校验
function onRemove(index: number): void {
    customRef.value?.remove(index);
}

function onRetry(index: number): void {
    customRef.value?.upload(index);
}
</script>

<style lang="scss">
.slot-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}

.slot-text {
    margin-top: 2px;
    font-size: 11px;
    color: #2979ff;
}

.file-row {
    display: flex;
    flex-direction: row;
    align-items: center;
}

.file-name {
    flex: 1;
    font-size: 14px;
    color: #303133;
}

.file-btn {
    padding-left: 10px;
}
</style>
`;

/** 完全自绘（mode=none） */
const headless = `
<template>
    <!-- 组件不出列表也不出添加入口：容器、方向与项内结构全由页面决定 -->
    <ux-upload
        ref="uploadRef"
        v-model="files"
        mode="none"
        accept="media"
        action="https://httpbin.org/post"
        :max-count="6"
    />
    <view class="headless-grid">
        <view
            v-for="(item, index) in files"
            :key="item.url + index"
            class="headless-card"
        >
            <image
                v-if="item.type === 'image' && item.url !== ''"
                class="headless-cover"
                mode="aspectFill"
                :src="item.url"
            />
            <text class="headless-name">{{ item.name }}</text>
            <view class="headless-del" @click="onRemove(index)">
                <ux-icon name="close" size="10" color="error" />
            </view>
        </view>
        <view
            v-if="files.length < 6"
            class="headless-add"
            :class="busy ? 'headless-add--disabled' : ''"
            @click="onChoose"
        >
            <ux-icon name="plus" size="22" color="info" />
            <text class="headless-add-text">添加</text>
        </view>
    </view>
</template>

<script setup lang="ts">
import type { UploadFile } from '@/uni_modules/uview-pro-x';

const files = ref<UploadFile[]>([]);
const uploadRef = ref<any | null>(null);

// 有文件正在上传时组件会拒绝新增，页面需自行置灰入口，避免点击后没反应
const busy = computed((): boolean => {
    for (let i = 0; i < files.value.length; i++) {
        if (files.value[i].status === 'uploading') return true;
    }
    return false;
});

// 选择、删除、重试全走实例方法；v-model / change / reject 照常生效，
// width / height / image-shape / show-add 这些内置展示属性在 none 下不再起作用
function onChoose(): void {
    if (busy.value) return;
    uploadRef.value?.choose();
}

function onRemove(index: number): void {
    uploadRef.value?.remove(index);
}
</script>

<style lang="scss">
.headless-grid {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
}

.headless-card {
    position: relative;
    width: 76px;
    margin-right: 8px;
    margin-bottom: 8px;
}

.headless-cover {
    width: 76px;
    height: 76px;
    border-radius: 6px;
}

.headless-name {
    width: 76px;
    margin-top: 2px;
    font-size: 11px;
    color: #606266;
}

.headless-del {
    position: absolute;
    top: 0;
    right: 0;
    width: 18px;
    height: 18px;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    border-bottom-left-radius: 6px;
    background-color: rgba(0, 0, 0, 0.4);
}

.headless-add {
    width: 76px;
    height: 76px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    border-width: 1px;
    border-style: dashed;
    border-color: #dcdfe6;
    background-color: #fafafa;
}

.headless-add-text {
    margin-top: 4px;
    font-size: 11px;
    color: #909399;
}

/* 上传中：添加格置灰 */
.headless-add--disabled {
    opacity: 0.5;
}
</style>
`;

export const codes = {
    basic,
    mode,
    displayItems,
    preview,
    deleteDisabled,
    accept,
    sourceSpec,
    limit,
    manual,
    fail,
    slot,
    headless
};
