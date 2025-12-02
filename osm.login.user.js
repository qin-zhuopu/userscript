// ==UserScript==
// @name          osm login
// @namespace     http://tampermonkey.net/
// @version       2025-07-04
// @description   try to take over the world!
// @author        You
// @match         https://osm.jereh.cn/client/login/index
// @icon          https://www.google.com/s2/favicons?sz=64&domain=jereh.cn
// @grant         none
// ==/UserScript==

(function() {
    'use strict';

    // *** 配置区 ***
    const SELECT_ID = 'js_select_logintype';
    const LOGIN_NAME_ID = 'js_login_name';
    const PASSWORD_ID = 'js_inputpass';
    const SUBMIT_BUTTON_ID = 'js_login'; // 登录按钮ID
    const TARGET_LOGIN_VALUE = '100'; // 对应 "AD域控认证" 的值
    const INTERVAL_MS = 1000; // 每 2 秒检查一次

    let intervalId = null;

    /**
     * 组合检查、设置和自动提交的定时执行函数
     */
    function periodicTask() {
        const selectElement = document.getElementById(SELECT_ID);
        const nameElement = document.getElementById(LOGIN_NAME_ID);
        const passElement = document.getElementById(PASSWORD_ID);
        const submitButton = document.getElementById(SUBMIT_BUTTON_ID);

        // 如果关键元素不存在，则跳过
        if (!selectElement || !submitButton) {
            return;
        }

        // --- 第一阶段：检查和设置登录类型 ---
        if (selectElement.value !== TARGET_LOGIN_VALUE) {
            // 如果不是 AD 认证，则切换到 AD 认证。

            // 1. 设置新值
            selectElement.value = TARGET_LOGIN_VALUE;

            // 2. 触发 'change' 事件，确保网页其他逻辑更新
            const event = new Event('change', { bubbles: true });
            selectElement.dispatchEvent(event);

            // 切换完成后，本次循环结束，等待下一轮 (2秒后) 检查用户名/密码
            return;
        }

        // --- 第二阶段：如果已是 AD 认证，则检查并提交 ---

        // 检查用户名和密码字段是否存在且有值
        const hasUsername = nameElement && nameElement.value.trim().length > 0;
        const hasPassword = passElement && passElement.value.trim().length > 0;

        // 如果 AD 已选中 并且 用户名和密码都已填写
        if (hasUsername && hasPassword) {
             // 清除定时器，避免重复操作
             clearInterval(intervalId);

             // 延迟 2 秒后点击按钮
             setTimeout(() => {
                 submitButton.click();
             }, INTERVAL_MS);
        }
    }

    // 页面加载完成后启动定时器
    window.addEventListener('load', function() {
        // 启动定时器，并将ID存储起来，以便满足条件时可以清除
        intervalId = setInterval(periodicTask, INTERVAL_MS);
    });

})();