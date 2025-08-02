// 写死在页面里的预载定义
// mw会在后续加载中将其导入mw.config
export interface RLCONF {
    // view,edit等
    wgAction: string;
    // 文章id，可用于生成链接
    wgArticleId: number;
    // 当前ns的正式名称（如特殊:的正式名称为special）
    WgCanonicalNamespace: string;
    // 当前页面的正式名称（如特殊:全部页面的正式ns和名称为special:allPages）
    wgCanonicalSpecialPageName: string | boolean;
    // 当前页最近个版本的id
    wgCurRevisionId: number;
    // 当前页面的nsid
    wgNamespaceNumber: number;
    // 站点名称
    wgSiteName: string;
    // 当前站点的id
    wgHuijiId: number;
    // 站点前缀
    wgHuijiPrefix: string;
    // 当前页面是否为文章页
    wgIsArticle: boolean;
    // 当前页面的contentmodel
    wgPageContentModel: string;
    // 页面完整名称（带NS）
    wgPageName: string;
    // 页面名称（不带NS）
    wgTitle: string;
    // 格式化后的页面名称（即mediawiki:pageTitle）
    wgPageTitleFormatted: string;
    // 用户id，未登录则不存在
    wgUserId?: number;
    // 用户名
    wgUserName: string | null;
    // 用户在当前站点的用户组
    wgUserGroups: string[];
    // 该页面边栏中应当显示的选项
    wgPageActions: Record<string, MwPageActionEntry>;
    wgHuijiUserInfo?: MwHuijiUserInfoInitial;
    // 二级导航array
    wgSubnav?: MwSubnavParent[];
    wgHuijiSiteInfo: {
        base: SiteInfoBase;
        commentCount: number;
    };
    // 如果是博客
    wgHuijiBlog?: {
        createDatetime: number;
        updateDatetime: number;
        author: UserInfoBase;
        authorTitle: {
            prefix?: {
                giftId: number;
                giftName: string;
                titleName: string;
            };
            suffix?: {
                giftId: number;
                giftName: string;
                titleName: string;
            };
        };
        authorAbout: string;
    };

    wgDiffNewId?: number; // 用于判断是否是diff页面
    wgDiffOldId?: number; // 用于判断是否是diff页面
}

// 用于定义写死在页面上的mw.config.values的类型
// RLCONF是写在页面上的，cockpit加载时就会有
// 以下的部分在cockpit加载时可能还没有，如需使用需要注意加载
export interface MwConfig extends RLCONF {
    // 属于content的ns列表
    wgContentNamespaces: number[];
    // nsid和ns名称的映射
    wgFormattedNamespaces: Record<number, string>;
    // ns名称和nsid的映射
    wgNamespaceIds: Record<string, number>;
}

/**
 * 页面上可用操作的列表
 */
export interface MwPageActionEntry {
    href: string;
    text: string;
    id: string;
    quick?: boolean; // 只有purge可能有，如果有的话，表示可以快速刷新
}

/**
 * 用户的最基础信息
 * - 主要用于生成用户链接
 * - avatartime为头像最后更新的时间戳，0的话表示没有上传过头像
 */
export interface UserInfoBase {
    id: string;
    name: string;
    avatartime: number;
}

/**
 * 站点的基础信息
 * - 主要用于生成用户链接
 * - avatartime为头像最后更新的时间戳，0的话表示没有上传过头像
 */
export interface SiteInfoBase {
    prefix: string;
    name: string;
    avatartime: number;
}

/**
 * mw.config.values.wgHuijiUserInfo
 */
export interface MwHuijiUserInfoInitial {
    isFollowedSite?: 0 | 1;
    avatar: string;
    label: string;
    username: string;
    profile: UserInfoBase & {
        levelInfo: {
            currLv: number;
            level: number;
            nextLv: number;
            point: number;
        };
        message: {
            attCount: number;
            msgCount: number;
        };
        title: {
            prefix: {
                giftId: number;
                giftName: string;
                titleName: string;
            };
            suffix: {
                giftId: number;
                giftName: string;
                titleName: string;
            };
        };
        phone: string; // 用户手机号，没有绑定为''，绑定的则隐去中间4位显示
    };
    social: {
        followingSite: SiteInfoBase[];
        followingSiteCount: number;
        followingUserCount: number;
        myFollowerCount: number;
    };
    activity: {
        editCount: number;
        editing: Record<string, number>;
    };
}

/**
 * mw.config.values.wgSubnav
 */
export interface MwSubnavChild {
    title: string;
    link: string;
    local?: boolean;
    external?: boolean;
}

export interface MwSubnavParent extends MwSubnavChild {
    sublinks?: MwSubnavChild[];
    textonly?: boolean;
}

export interface MWResponseBase {
    error?: {
        code: string;
        info: string;
        '*': string;
    };
    warnings?: {
        [key: string]: string;
    };
}

export interface MwQueryResponse extends MWResponseBase {
    batchComplete: string;
    query: {
        pages: Record<
            string,
            {
                pageid: number;
                ns: number;
                title: string;
                revisions?: {
                    slots: Record<
                        string,
                        { contentmodel: string; contentformat: string; '*': string }
                    >;
                }[];
            }
        >;
    };
}

export interface MwApiEditResponse extends MWResponseBase {
    edit: {
        result: string;
        pageid: number;
        title: string;
        contentmodel: string;
        oldrevid: number;
        newrevid: number;
        newtimestamp: string;
    };
}
