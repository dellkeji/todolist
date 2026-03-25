import notifier from 'node-notifier';
import path from 'path';

interface NotifyOptions {
  title: string;
  message: string;
}

/**
 * 发送 Windows 桌面通知
 */
export function sendDesktopNotification(options: NotifyOptions): void {
  notifier.notify({
    title: options.title,
    message: options.message,
    appID: 'TodoList',
    sound: true,
    wait: false
  }, (err) => {
    if (err) {
      console.error('发送桌面通知失败:', err);
    }
  });

  console.log(`📢 桌面通知已发送: ${options.title} - ${options.message}`);
}

/**
 * 发送企业微信 webhook 消息
 */
export async function sendWeComNotification(webhookUrl: string, options: NotifyOptions): Promise<boolean> {
  if (!webhookUrl) {
    console.log('未配置企业微信 Webhook URL');
    return false;
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        msgtype: 'text',
        text: {
          content: `${options.title}\n${options.message}`
        }
      })
    });

    if (response.ok) {
      console.log(`📢 企业微信通知已发送: ${options.title}`);
      return true;
    } else {
      console.error('企业微信通知发送失败:', response.status);
      return false;
    }
  } catch (error) {
    console.error('企业微信通知发送失败:', error);
    return false;
  }
}

/**
 * 发送通知（根据配置选择通知方式）
 */
export async function sendNotification(
  options: NotifyOptions,
  config: { webhookUrl?: string; enableDesktopNotify?: boolean; enableWeComNotify?: boolean }
): Promise<void> {
  // Windows 桌面通知
  if (config.enableDesktopNotify) {
    sendDesktopNotification(options);
  }

  // 企业微信通知
  if (config.enableWeComNotify && config.webhookUrl) {
    await sendWeComNotification(config.webhookUrl, options);
  }
}
