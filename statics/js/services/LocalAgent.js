/**
 * Đường dẫn và định dạng dữ liệu của print local app.
 */
import { Client } from '@stomp/stompjs';
import { authorized } from './HttpClient.js';

const AGENT_URL = 'http://127.0.0.1:9999';
const WS_URL = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
const WAIT = 10000;

const offline = () => new Error('Không gọi được chương trình máy chủ in. Hãy mở chương trình trên máy này rồi thử lại.');

async function call(path, options = {}) {
    const response = await fetch(`${AGENT_URL}${path}`, { signal: AbortSignal.timeout(5000), ...options })
        .catch(() => { throw offline(); });
    if (!response.ok) {
        throw new Error(`Chương trình máy chủ in từ chối (mã ${response.status})`);
    }
}

let queue = Promise.resolve();

export const LocalAgent = {
    // Gửi data host-device để local app ghi lại file props, rồi kích hoạt nếu đang chờ
    async connect(host) {
        await call('/host-device/sign-up', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: host.token, hostId: host.id }),
        });
        if (host.status === 'READY') return host;
        const activated = await authorized('PATCH', `/host-device/${host.id}`);
        return { ...host, ...activated, status: activated?.status ?? 'READY' };
    },

    // Đảm bảo lấy dữ liệu của shop cuối cùng khi đổi shop liên tục
    sync(shopId, isCurrent) {
        queue = queue.then(async () => {
            if (!isCurrent()) return;
            const host = await authorized('GET', `/host-device/${shopId}`);
            if (isCurrent()) {
                await this.connect(host);
            }
        }).catch(error => {
            // chưa đăng ký máy chủ, không có quyền, hoặc máy này không chạy local app: bỏ qua
            console.warn('Không đồng bộ được máy chủ in:', error.message);
        });
        return queue;
    },

    // Lấy danh sách máy in trực tiếp từ local app
    async printers() {
        const response = await fetch(`${AGENT_URL}/host-device/printers`, {
            method: 'GET',
            signal: AbortSignal.timeout(5000),
        }).catch(() => {
            throw offline();
        });

        if (!response.ok) {
            throw new Error(`Chương trình máy chủ in từ chối (mã ${response.status})`);
        }

        const printers = await response.json();

        if (!Array.isArray(printers) || !printers.every(p => typeof p === 'string')) {
            throw new Error('Chương trình máy chủ in trả về dữ liệu không đúng định dạng');
        }

        return printers;
    },
};
