// ==UserScript==
// @name          osm open servers
// @namespace     http://tampermonkey.net/
// @version       2025-11-25
// @description   执行自动化登录流程：搜索IP、点击SSH、点击立即登录。
// @author        You
// @match         https://osm.jereh.cn/client/index/maintenance
// @icon          https://www.google.com/s2/favicons?sz=64&domain=jereh.cn
// @grant         none
// ==/UserScript==

(function() {
    'use strict';

    // 默认的目标 IP 地址列表 (您可以根据需要添加或修改)
    const ipList = ['10.1.12.103', '10.1.8.37'];
    const checkInterval = 500; // 检查间隔（毫秒）

    // ----------------------------------------------------
    // Step 4 函数定义: 不断寻找并点击“立即登录”按钮
    // ----------------------------------------------------

    function startLoginCheck() {
        console.log(`--- Step 4: 启动定时器，寻找“立即登录”按钮 ---`);
        const loginSelector = 'button[type="button"][mark="login"].btn-primary';

        const loginCheckTimer = setInterval(() => {
            const loginButton = document.querySelector(loginSelector);

            if (loginButton) {
                // 检查按钮是否可见
                const isVisible = loginButton.offsetWidth > 0 &&
                                  loginButton.offsetHeight > 0 &&
                                  window.getComputedStyle(loginButton).display !== 'none';

                if (isVisible) {
                    console.log("✅ 找到 **可见的** '立即登录' 按钮，正在点击...");

                    loginButton.click();

                    // 停止定时器
                    clearInterval(loginCheckTimer);

                    console.log("--- 脚本执行完毕：'立即登录' 按钮已点击。 ---");

                    // 重新启用所有 IP 按钮
                    document.querySelectorAll('.ip-trigger-button').forEach(btn => {
                        btn.disabled = false;
                        btn.style.backgroundColor = '#28a745';
                        if (btn.hasAttribute('data-original-text')) {
                             btn.textContent = btn.getAttribute('data-original-text');
                        }
                    });
                } else {
                    console.log(`⏳ 按钮存在但不可见，继续等待... (${new Date().toLocaleTimeString()})`);
                }
            } else {
                console.log(`⏳ 正在等待 '立即登录' 按钮出现... (${new Date().toLocaleTimeString()})`);
            }
        }, checkInterval);
    }

    /**
     * 执行完整的自动化登录序列。
     */
    function performLoginSequence(targetIp) {
        if (!targetIp) {
            console.error("❌ 缺少目标 IP 参数，无法执行登录序列。");
            return;
        }

        // ----------------------------------------------------
        // Step 1: 填充输入框并点击搜索按钮 (仅执行一次)
        // ----------------------------------------------------

        console.log(`--- Step 1: 正在填充搜索框 (${targetIp}) 并点击搜索按钮 ---`);

        const searchInput = document.querySelector('.bh-search-input');
        const searchButton = document.querySelector('#search_span button[type="button"]');

        if (searchInput && searchButton) {
            searchInput.value = targetIp;
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
            searchButton.click();
            console.log(`✅ 已在搜索框填入 ${targetIp} 并点击搜索。`);
        } else {
            console.error("❌ 搜索输入框或搜索按钮未找到，无法启动后续步骤。");
            return;
        }

        // ----------------------------------------------------
        // Step 2 & 3: 不断寻找目标 IP 所在行并点击 SSH/RDP 按钮 (使用定时器等待搜索结果)
        // ----------------------------------------------------

        console.log(`--- Step 2 & 3: 启动定时器，等待并查找 IP 对应行和 SSH/RDP 按钮 ---`);

        const sshCheckTimer = setInterval(() => {
            // 1. 查找表格 #a 中所有包含目标 IP 选项的 option 元素
            const ipOption = document.querySelector(`#a option[value="${targetIp}"]`);

            if (ipOption) {
                // 通过 option 找到其所在的表格行 (tr)
                const targetRow = ipOption.closest('tr');

                if (targetRow) {
                    // 2. 查找该行中 title="SSH" 或 title="RDP" 的按钮
                    // 使用逗号分隔选择器实现 OR 逻辑
                    const sshRdpButton = targetRow.querySelector('button[title="SSH"], button[title="RDP"]');

                    if (sshRdpButton) {
                        const buttonTitle = sshRdpButton.title;
                        console.log(`✅ 成功找到 IP ${targetIp} 所在行和 ${buttonTitle} 按钮。`);
                        console.log(`🚀 正在点击 ${buttonTitle} 按钮...`);
                        sshRdpButton.click();

                        clearInterval(sshCheckTimer);
                        console.log(`✅ ${buttonTitle} 按钮点击完成，启动 Step 4 检查。`);

                        startLoginCheck();
                    } else {
                         // 找到了行，但 SSH 或 RDP 按钮都未出现，继续等待
                         console.log(`⏳ 找到了 IP 行，但 SSH/RDP 按钮未出现，继续等待... (${new Date().toLocaleTimeString()})`);
                    }
                } else {
                     console.log(`⏳ 找到了 IP 选项，但行结构不完整，继续等待... (${new Date().toLocaleTimeString()})`);
                }
            } else {
                // 没找到 IP 行，可能搜索结果还没出来，继续等待
                console.log(`⏳ 正在等待搜索结果出现 IP ${targetIp} ... (${new Date().toLocaleTimeString()})`);
            }
        }, checkInterval);
    }

    // ----------------------------------------------------
    // UI 按钮封装方法
    // ----------------------------------------------------

    // 唯一的 Flexbox 容器 ID
    const CONTAINER_ID = 'autoLoginButtonsContainer';

    /**
     * 设置并返回固定在左下角的 Flexbox 容器。
     * @returns {HTMLElement} 按钮容器元素。
     */
    function setupButtonContainer() {
        let container = document.getElementById(CONTAINER_ID);
        if (!container) {
            container = document.createElement('div');
            container.id = CONTAINER_ID;

            // 设置固定在左下角的 Flexbox 样式
            container.style.position = 'fixed';
            container.style.bottom = '10px';
            container.style.left = '10px';
            container.style.zIndex = '99999';
            container.style.display = 'flex';
            container.style.flexWrap = 'wrap';
            container.style.maxWidth = '90vw';
            container.style.gap = '10px';
            container.style.padding = '5px';

            document.body.appendChild(container);
        }
        return container;
    }

    /**
     * 创建并添加一个 IP 触发按钮。
     * @param {string} ip - 按钮上显示的 IP 地址。
     */
    function createIpButton(ip) {
        const container = setupButtonContainer(); // 确保容器存在

        const triggerButton = document.createElement('button');
        triggerButton.textContent = ip;
        triggerButton.className = 'ip-trigger-button'; // 用于统一选择和修改状态
        triggerButton.setAttribute('data-original-text', ip); // 存储原始文本

        // 设置按钮基础样式
        triggerButton.style.padding = '10px 15px';
        triggerButton.style.backgroundColor = '#28a745'; // 绿色
        triggerButton.style.color = 'white';
        triggerButton.style.border = 'none';
        triggerButton.style.borderRadius = '8px';
        triggerButton.style.cursor = 'pointer';
        triggerButton.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
        triggerButton.style.fontSize = '14px';
        triggerButton.title = `点击执行自动登录到 ${ip}`;

        // 添加点击事件监听器
        triggerButton.addEventListener('click', (e) => {
            // 禁用所有按钮并修改当前按钮状态
            document.querySelectorAll('.ip-trigger-button').forEach(btn => {
                btn.disabled = true;
                btn.style.backgroundColor = '#6c757d'; // 灰色
            });

            e.target.style.backgroundColor = '#ffc107'; // 黄色，表示正在执行
            e.target.textContent = '执行中...';

            // 执行登录序列
            performLoginSequence(ip);
        });

        container.appendChild(triggerButton);
    }

    // ----------------------------------------------------
    // 脚本主入口：创建所有按钮
    // ----------------------------------------------------

    // 遍历 IP 列表，为每个 IP 创建一个按钮
    ipList.forEach(createIpButton);

})();