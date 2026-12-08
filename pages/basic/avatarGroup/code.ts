/**
 * avatarGroup 演示代码片段
 * 每个片段为可直接运行的完整示例（含 template / script / style）
 */

/** 基础层叠：头像自动压盖 */
const basic = `
<template>
    <ux-avatar-group>
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar1.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar2.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar3.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar4.png" />
    </ux-avatar-group>
</template>
`;

/** 超出折叠：max 之后折成 +N */
const max = `
<template>
    <!-- max=3：只显示前 3 个头像，剩余 3 个折叠成 +3 -->
    <ux-avatar-group :max="3">
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar1.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar2.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar3.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar4.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar5.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar6.png" />
    </ux-avatar-group>
</template>
`;

/** 自定义折叠文案与字号 + 点击回传 */
const collapseText = `
<template>
    <ux-avatar-group
        collapse-text="更多"
        collapse-text-size="12"
        :max="3"
        @exceed="onExceed"
    >
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar1.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar2.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar3.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar4.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar5.png" />
    </ux-avatar-group>
</template>

<script setup lang="ts">
const onExceed = (count: number) => {
    uni.showToast({ title: '还有 ' + count + ' 个头像', icon: 'none' });
};
</script>
`;

/** 尺寸与形状继承 */
const inherit = `
<template>
    <!-- 组上统一给 size / shape，子头像不传即继承 -->
    <ux-avatar-group shape="square" size="large">
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar1.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar2.png" />
        <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar3.png" />
    </ux-avatar-group>
</template>
`;

/** 重叠比例：0 不重叠，0.5 重度压盖 */
const overlap = `
<template>
    <view class="avatar-group-row">
        <view class="avatar-group-item">
            <ux-avatar-group :overlap="0">
                <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar1.png" />
                <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar2.png" />
                <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar3.png" />
            </ux-avatar-group>
        </view>
        <view class="avatar-group-item">
            <ux-avatar-group :overlap="0.5">
                <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar4.png" />
                <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar5.png" />
                <ux-avatar src="https://ik.imagekit.io/anyup/uview-pro/avatar/avatar6.png" />
            </ux-avatar-group>
        </view>
    </view>
</template>

<style scoped>
.avatar-group-row {
    display: flex;
    flex-direction: row;
    align-items: center;
}
.avatar-group-item {
    margin-right: 24px;
}
</style>
`;

export const codes = {
    basic,
    max,
    collapseText,
    inherit,
    overlap
};
