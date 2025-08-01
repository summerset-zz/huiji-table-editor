import { MwConfig, RLCONF } from './mw';
import type { AxiosStatic } from 'axios';
import type { DialogApiInjection } from 'naive-ui/es/dialog/src/DialogProvider';
import type { LoadingBarApiInjection } from 'naive-ui/es/loading-bar/src/LoadingBarProvider';
import type { MessageApiInjection } from 'naive-ui/es/message/src/MessageProvider';
import type { NotificationApiInjection } from 'naive-ui/es/notification/src/NotificationProvider';
import type Handsontable from 'handsontable';
declare global {
    interface Window {
        $message: MessageApiInjection;
        $dialog: DialogApiInjection;
        $loadingbar: LoadingBarApiInjection;
        $notification: NotificationApiInjection;
        CHP: Promise<any>;
        RLCONF: RLCONF;
        mw?: {
            config: {
                get(key: keyof MwConfig): any;
                values: MwConfig;
            };
            user: any;
        };
        uni?: any;
        $: any;
        axios?: AxiosStatic;
        Handsontable?: typeof Handsontable;

        huijiTableEditorConfig?: {
            namespaceIds: number[];
        };
        $cockpitUtil: {
            parseForm: (data: Record<string, any>, withBracket?: boolean) => FormData;
        };
    }
}
