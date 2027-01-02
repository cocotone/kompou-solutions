// 図の内容。ユースケースごとに、ファイル名 → [型, 題名, データ]。
// example/ で始まるものは example/images/ に、それ以外は images/ に出力する。
// 書く内容は README と docs/build-report.md で確かめた事実だけにする。

export const cases = {
  'it-admin-mdm-packaging': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'アプリの提供元', roles: [['globe', '他社のメーカー', 'アプリを提供する', '手を加えずに、そのまま使ってもらえる']] },
        { org: '情シス', roles: [
          ['person', 'パッケージの担当者', 'アプリと会社の設定を 1 つにまとめる', 'Windows だけ、Mac だけで、両 OS 分を作れる', 1],
          ['cloud', 'MDM の担当者', 'テスト端末で確かめて配る', '登録に使う値が、書き出されて手元にある']] },
        { org: '社内の各部署', roles: [
          ['win', 'Windows の社員', '仕事でアプリを使う', '会社の設定が入った状態で届く'],
          ['laptop', 'Mac の社員', '仕事でアプリを使う', '同じ内容を、同じ版で受け取れる']] },
      ], edges: ['アプリを\n渡す', 'MDM で\n配る'] }],
    'before-after': ['compare', 'Windows 中心の情シスが、Mac 用の pkg を作るとき', {
      before: { steps: [['win', 'Mac 用アプリを受け取る', ''], ['stop', 'Mac を用意する', 'または、外部に頼む', 1], ['box', 'pkg を作る', 'Mac 用の道具を覚える', 1], ['cloud', 'MDM に登録', '']], result: 'パッケージを作るためだけに、Mac の用意や委託の手間がかかる' },
      after: { steps: [['win', 'Mac 用アプリを受け取る', ''], ['gear', '会社の設定を添える', '設定ファイルを置く'], ['box', 'Windows のまま作る', 'pkg も MSI も 1 つの定義から'], ['cloud', 'MDM に登録', '値は自動で書き出す']], result: 'Mac を用意せずに、普段の Windows 1 台で両 OS 分を作れる' } }],
    'workflow': ['swim', '依頼を受けてから配るまで', {
      lanes: [['person', 'パッケージの担当者'], ['laptop', '普段の PC'], ['cloud', 'MDM の担当者']],
      steps: [[0, '使用許諾を確かめる', '包み直して配ってよいか'], [0, 'アプリと設定を置く', 'vendor/ と config/'], [1, 'パッケージを作る', 'MSI、pkg、dmg'], [1, '登録値を書き出す', '製品コードやコマンド'], [2, 'テスト端末に配る', '導入、更新、削除を確認'], [2, '全社に配る', '']] }],
    'mdm-conditions': ['ladder', 'どの方法で配るかの選び方', {
      questions: [
        ['Windows の PC に配りますか', 'win', 'MSI を使う', 'Intune では「基幹業務アプリ」に登録する。Configuration Manager でも配れる'],
        ['Mac に、Intune から配りますか', 'laptop', 'pkg を使う。登録方法で条件が変わる', '「基幹業務アプリ」は Apple の証明書での署名が必須。「アンマネージド PKG」は未署名でも登録できる'],
        ['Mac に、Jamf Pro から配りますか', 'look', '先に条件を確かめる（要確認）', '形式と署名の条件を、公式文書で確認できていない'],
      ], last: ['chat', '配布先の担当者に確かめる', '必要な形式、署名の要否、アンインストールの方法を聞く'] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['vendor/', '受け取ったアプリ（ここではダミー）'], ['config/config.json', '会社の設定'], ['installer.ts', '置き場所と製品名の定義']],
      steps: [['ダミーのアプリを用意する', '自分の vendor/ があれば行わない'], ['MSI / pkg / dmg を作る', 'kompou build'], ['中身を読み、登録値を書き出す', 'kompou inspect']],
      outputs: [['VendorViewer-4.2.0.msi', 'Windows 用'], ['VendorViewer-4.2.0.pkg / .dmg', 'Mac 用'], ['mdm-info.md', 'MDM の登録画面に入れる値']],
      checks: ['アプリと設定が、決めた場所に入っている', 'pkg から取り出したアプリが、同梱の設定を読んで起動する'] }],
  },

  'internal-tools-and-configs': {
    'who': ['who', '誰が配り、誰が助かるか', {
      cols: [
        { org: '配る側（会社の IT 部門）', roles: [
          ['person', '情シス', 'VPN 設定、証明書、フォントを管理する', '直すのは 1 か所。両 OS に同じ版を配れる', 1],
          ['code', '社内の開発チーム', '社内ツールを作る', 'インストーラーの作り方を OS ごとに覚えなくてよい']] },
        { org: '受け取る側（社員）', roles: [
          ['win', 'Windows の社員', 'VPN や社内ツールを使う', '手順書を見ながら設定しなくてよい'],
          ['laptop', 'Mac の社員', 'VPN や社内ツールを使う', 'Windows の人と同じ設定が届く'],
          ['chat', '社内の問い合わせ窓口', '設定の質問に答える', 'どの版が入っているかを、番号で確かめられる']] },
      ], edges: ['MSI と pkg を配る'] }],
    'before-after': ['compare', '設定を変えるときの、これまでとこれから', {
      before: { steps: [['gear', '設定を変える', ''], ['win', 'Windows 用を作る', 'Windows で、専用の道具', 1], ['laptop', 'Mac 用を作る', 'Mac に移って、もう一度', 1], ['chat', '配る', 'OS で内容がずれることがある', 1]], result: '同じ作業を 2 回行い、中身がずれる原因にもなる' },
      after: { steps: [['gear', '設定を変える', '直すのは 1 か所'], ['file', '版の番号を上げる', ''], ['win', 'Windows のまま作る', 'Mac 用も、1 つの定義から'], ['cloud', '配る', '同じ中身、同じ番号']], result: 'Mac を用意せずに、1 回の変更が両 OS に同じ版として届く' } }],
    'workflow': ['swim', '設定を変えてから社員に届くまで', {
      lanes: [['person', '情シス'], ['laptop', '作成用の PC 1 台'], ['team', '社員の PC']],
      steps: [[0, '設定を変える', 'payload/ のファイル'], [0, '版を上げる', '1.0.0 → 1.1.0'], [1, 'まとめて作る', 'MSI、pkg、dmg'], [2, '検証機で確かめる', '導入と削除'], [0, 'MDM などで配る', ''], [2, '新しい設定になる', '']] }],
    'certificate': ['nest', '証明書は、置くことと信頼させることを分ける', {
      cols: [
        { icon: 'box', title: 'このインストーラーが行うこと', note: 'ファイルを置く', items: [['VPN の設定', '決まったフォルダーに置く'], ['証明書のファイル', '置くだけ。まだ信頼されない'], ['フォント、社内ツール', 'すぐに使える状態にする']] },
        { icon: 'shield', title: 'MDM などで行うこと', note: 'PC に信頼させる', kind: 'hi', items: [['Windows', 'グループポリシーか、MDM の証明書プロファイル', 'hi'], ['Mac', 'MDM の証明書プロファイル', 'hi']] },
      ], note: 'Mac では、スクリプトから無人で証明書を信頼させる方法を、Apple がサポートしていません。' }],
    'example/locations': ['grid', '同じ中身が、OS ごとの決まった場所に入る', {
      heads: ['配るもの', 'Windows での場所', 'Mac での場所'], widths: [210, 360, 374], mono: true,
      rows: [['cloud', 'VPN の設定', 'C:\\ProgramData\\Example Corp\\vpn', '/Library/Application Support/Example Corp/vpn'], ['shield', 'ルート証明書', 'C:\\ProgramData\\Example Corp\\certs', '/Library/Application Support/Example Corp/certs'], ['font', 'フォント', 'C:\\Windows\\Fonts', '/Library/Fonts'], ['code', '社内ツール', 'C:\\Program Files\\Example Corp Tools', '/usr/local/bin']] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['payload/vpn/', 'VPN の設定'], ['payload/certs/', 'ダミーの証明書'], ['payload/fonts/', 'フォント'], ['payload/tools/', '社内ツール it-check'], ['installer.ts', '両 OS 共通の定義']],
      steps: [['Windows 用を作る', 'kompou build --target msi'], ['Mac 用を作る', 'kompou build --target pkg'], ['Mac 用のディスクイメージを作る', 'kompou build --target dmg']],
      outputs: [['it-settings-1.0.0.msi', 'Windows 用'], ['it-settings-1.0.0.pkg', 'Mac 用'], ['it-settings-1.0.0.dmg', 'Mac 用のディスクイメージ']],
      checks: ['4 種類の中身が、MSI と pkg のそれぞれで決めた場所に入っている'] }],
  },

  'msi-inspection': {
    'who': ['who', '誰が調べ、誰が助かるか', {
      cols: [
        { org: 'ソフトの提供元', roles: [['globe', '他社のメーカー', '新しい版の MSI を渡す', '質問が具体的になり、答えやすい']] },
        { org: '情シス・セキュリティ', roles: [
          ['look', '審査の担当者', '入れてよいソフトかを調べる', '入れる前に、何が変わるかが分かる', 1],
          ['shield', 'セキュリティの責任者', '配ってよいかを決める', '毎回同じ形の報告書で判断できる']] },
        { org: '社内', roles: [['team', '社員', '配られたソフトを使う', '確認を経たソフトが届く']] },
      ], edges: ['MSI を\n渡す', '承認後に\n配る'] }],
    'before-after': ['compare', '新しい版を審査するときの、これまでとこれから', {
      before: { steps: [['box', 'MSI が届く', ''], ['win', '検証用の PC に入れる', '入れてみるまで分からない', 1], ['look', '変わった点を探す', '毎回、はじめから', 1], ['shield', '判断する', '']], result: '版が上がるたびに、同じ確認を繰り返す' },
      after: { steps: [['box', 'MSI が届く', ''], ['file', '報告書を作る', 'インストールしない'], ['look', '増えた点から調べる', '前の版との違い'], ['win', '検証用の PC で確かめる', '見る点を絞れる'], ['shield', '判断する', '']], result: '最初の確認が速くなり、詳しく見る点が分かる' } }],
    'workflow': ['swim', '届いてから判断するまで', {
      lanes: [['look', '審査の担当者'], ['laptop', '手元の PC'], ['globe', '提供元']],
      steps: [[0, 'MSI を受け取る', '前の版も用意する'], [1, '報告書を作る', 'review.sh'], [0, '増えた点を見る', '自動起動、常駐など'], [2, '分からない点に答える', 'ポート番号など'], [0, '検証機で確かめる', 'ウイルス対策の確認も'], [0, '配るかを決める', '報告書を記録に残す']] }],
    'visibility': ['grid', '報告書で分かること、分からないこと', {
      heads: ['調べるもの', 'いまの Kompou で見えるか', '足りないときの確かめ方'], widths: [270, 360, 314],
      rows: [['file', '置かれるファイル', ['ok', '場所と大きさが分かる'], '-'], ['gear', '自動起動などの設定', ['ok', '登録される場所と名前が分かる'], '-'], ['clock', '常駐するサービス', ['ok', '名前と、動かすアカウントが分かる'], '-'], ['globe', 'ファイアウォール', ['part', '処理があることだけ分かる'], 'ポート番号を提供元に聞く'], ['clock', '定期的に動くタスク', ['part', '動かすプログラムの場所まで分かる'], '引数と時刻を提供元に聞く'], ['shield', '安全かどうか', ['no', '分からない'], 'ウイルス対策ソフトと検証機で確かめる']] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['incoming-src/', '「届いた MSI」の代わりの元データ'], ['review.sh', '報告書を作るスクリプト']],
      steps: [['1.0.0 と 2.0.0 を作る', 'kompou build'], ['2.0.0 の中身を読む', 'kompou inspect'], ['1.0.0 との違いを出す', 'kompou diff']],
      outputs: [['incoming-1.0.0.msi', '前の版'], ['incoming-2.0.0.msi', '設定を 3 つ増やした版'], ['review.md', '審査の報告書']],
      checks: ['報告書に、増えた自動起動の設定が出ている', '報告書に、ファイアウォールとタスクの処理の名前が出ている'] }],
  },

  'saas-agent-distribution': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'SaaS 事業者', roles: [
          ['code', 'エージェントの開発者', 'エージェントを作る', '顧客ごとにビルドし直さなくてよい'],
          ['team', '導入支援の担当者', '顧客ごとの設定を用意する', '一覧を渡すだけで、全社分がそろう', 1]] },
        { org: '顧客の情シス', roles: [['cloud', 'MDM の担当者', '受け取って社内に配る', '設定を手で入力せずに配れる', 1]] },
        { org: '顧客の社員', roles: [['laptop', 'PC の利用者', '普段どおり仕事をする', '自分で入れる作業がない']] },
      ], edges: ['自社用の\nMSI と pkg', 'MDM で\n配る'] }],
    'before-after': ['compare', '新しい顧客が増えたときの、これまでとこれから', {
      before: { steps: [['person', '契約が決まる', ''], ['gear', '設定を書き換える', '顧客ごとに', 1], ['win', 'Windows で MSI を作る', '', 1], ['laptop', 'Mac で pkg を作る', '', 1], ['cloud', '顧客に渡す', '']], result: '顧客が増えるほど、OS ごとの作業も増える' },
      after: { steps: [['person', '契約が決まる', ''], ['file', '一覧に 1 行足す', 'ID と接続先'], ['ci', 'まとめて作る', 'MSI と pkg を 1 台で'], ['cloud', '顧客に渡す', '']], result: '100 社分（200 個）を約 15 秒で作れた（サンプルでの実測。署名を除く）' } }],
    'workflow': ['swim', '契約から、顧客の PC で動くまで', {
      lanes: [['team', 'SaaS 事業者'], ['ci', '作成環境 1 台'], ['cloud', '顧客の情シス']],
      steps: [[0, '一覧に顧客を足す', 'customers.json'], [1, '一覧を確かめる', '重複や抜けで止まる'], [1, '顧客ごとに作る', 'MSI と pkg'], [0, '署名して渡す', '顧客の数だけ必要'], [2, 'テスト端末で確認', ''], [2, '社内に配る', '']] }],
    'secrets': ['nest', 'パッケージに入れるもの、入れないもの', {
      cols: [
        { icon: 'box', title: 'パッケージに入れる', note: '受け取った人が取り出せる前提で選ぶ', items: [['契約の ID', 'どの顧客のものかを見分ける'], ['接続先の URL', 'データの送り先'], ['エージェント本体', '全顧客で共通']] },
        { icon: 'key', title: '入れない', note: '秘密の情報', items: [['パスワード、API キー', '中身は誰でも取り出せるため', 'no'], ['署名用の鍵', '作成環境の外に出さない', 'no']] },
        { icon: 'shield', title: '代わりの方法', note: '最初の起動時に渡す', kind: 'hi', items: [['端末ごとの認証情報', '初回の接続時に発行する', 'hi']] },
      ] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['agent/', 'エージェントのソース（Go）'], ['customers/customers.json', 'ダミーの顧客 3 社'], ['installer.ts', '全顧客で共通の定義'], ['macos/', 'Mac で常駐させる設定']],
      steps: [['エージェントをビルドし、テストする', 'go test / go build'], ['顧客ごとの設定を差し込む', 'generate.sh'], ['3 社分をまとめて作る', 'kompou build'], ['出来たものから設定を取り出す', 'kompou import']],
      outputs: [['out/acme/', 'acme 用の MSI と pkg'], ['out/globex/', 'globex 用の MSI と pkg'], ['out/initech/', 'initech 用の MSI と pkg']],
      checks: ['取り出した設定が、その顧客の ID と一致する', 'pkg から取り出したエージェントが、その設定を読む'] }],
  },

  'ci-runner-consolidation': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'ソフトウェアの提供会社', roles: [
          ['code', '開発チーム', 'タグを打ってリリースする', '直すワークフローが 1 つになる', 1],
          ['ci', 'CI の管理者', '実行環境と費用を管理する', 'インストーラー作成のための Mac 環境を減らせる', 1],
          ['coin', '予算の責任者', 'CI の費用を見る', '高い単価の利用時間を減らせる']] },
        { org: '利用者', roles: [['win', 'Windows の利用者', 'アプリを使う', 'これまでどおり MSI で入れられる'], ['laptop', 'Mac の利用者', 'アプリを使う', 'これまでどおり pkg で入れられる']] },
      ], edges: ['リリースを\n公開する'] }],
    'before-after': ['compare', 'リリースの、これまでとこれから', {
      before: { steps: [['code', 'タグを打つ', ''], ['ci', 'Linux でビルド', ''], ['win', 'Windows で MSI を作る', '1 分 $0.010', 1], ['laptop', 'macOS で pkg を作る', '1 分 $0.062', 1], ['globe', '公開', '']], result: 'インストーラーを作るためだけに、OS ごとの環境を動かしている' },
      after: { steps: [['code', 'タグを打つ', ''], ['ci', 'Linux でビルド', ''], ['box', '同じ Linux で MSI と pkg', '1 分 $0.006'], ['globe', '公開', '']], result: '1 つのジョブで、両 OS のインストーラーがそろう' } }],
    'workflow': ['swim', 'タグを打ってから公開するまで', {
      lanes: [['code', '開発者'], ['ci', 'Linux の CI 1 台'], ['win', '検証用の Windows / Mac']],
      steps: [[0, 'タグを打つ', 'v1.0.0'], [1, 'プログラムを作る', '両 OS 用'], [1, 'インストーラーを作る', 'MSI、pkg、dmg'], [2, '実機で確かめる', 'リリース前だけ動かす'], [0, '署名して公開する', '']] }],
    'cost': ['bars', '1 分あたりの料金（GitHub Actions の標準の環境）', {
      rows: [['ci', 'Linux', 0.006, '$0.006（基準）', 1], ['win', 'Windows', 0.010, '$0.010（約 1.7 倍）'], ['laptop', 'macOS', 0.062, '$0.062（約 10.3 倍）']],
      note: '出典：GitHub「Actions runner pricing」（2026-12-19 に確認）。減らせるのは、インストーラーを作るためだけの時間です。プログラムのビルドやテストに使っている時間は残ります。' }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['app/', 'コマンドのソース（Go）'], ['makefat.go', 'Intel 用と Apple シリコン用を 1 つにまとめる'], ['installer.ts', '両 OS 共通の定義']],
      steps: [['Windows 用を作る', 'GOOS=windows go build'], ['Mac 用を 2 種類作り、1 つにまとめる', 'GOOS=darwin go build'], ['インストーラーを作る', 'kompou build']],
      outputs: [['relay-1.0.0.msi', 'Windows 用'], ['relay-1.0.0.pkg', 'Mac 用'], ['relay-1.0.0.dmg', 'Mac 用のディスクイメージ']],
      checks: ['プログラムが、MSI と pkg の決めた場所に入っている', 'pkg から取り出したプログラムが起動する'] }],
  },

  'split-build-and-packaging': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'ソフトウェアの提供会社', roles: [
          ['code', '各 OS の開発者', 'プログラムを作る', '署名の鍵を持たずに済む'],
          ['box', 'リリースの担当者', 'インストーラーを作る', '手順が 1 か所にまとまる', 1],
          ['key', '署名の責任者', '署名用の鍵を守る', '鍵の置き場所が 1 か所になる', 1]] },
        { org: '受け取る側', roles: [['shield', '顧客の情シス', '本物かを確かめて配る', '提供元を署名で確かめられる'], ['person', '利用者', 'アプリを使う', '偽物を入れる危険が減る']] },
      ], edges: ['署名済みの\nものを渡す'] }],
    'before-after': ['compare', '署名の鍵の、これまでとこれから', {
      before: { steps: [['win', 'Windows でビルド', ''], ['key', 'その場で作成と署名', '鍵が必要', 1], ['laptop', 'Mac でビルド', ''], ['key', 'その場で作成と署名', 'ここにも鍵が必要', 1], ['globe', '公開', '']], result: '鍵が複数の環境にあり、確かめる場所も漏れる危険も増える' },
      after: { steps: [['code', '各 OS でビルド', '鍵は不要'], ['box', '1 か所に集めて作成', '鍵は不要'], ['key', '署名だけを行う', '鍵はここだけ'], ['globe', '公開', '']], result: '鍵に触れる人と環境を、1 か所に絞れる' } }],
    'workflow': ['swim', '鍵を持つ作業だけを切り離す', {
      lanes: [['code', '各 OS の\nビルド環境'], ['box', '作成環境\n（鍵なし）'], ['key', '署名環境\n（鍵あり）']],
      steps: [[0, 'プログラムを作る', 'exe と .app'], [1, '署名するものを並べる', 'kompou stage'], [2, 'プログラムに署名', 'kompou sign'], [1, 'インストーラーを作る', 'build --payload'], [2, 'インストーラーに署名', 'Mac は公証も'], [1, '公開する', '']] }],
    'signing-status': ['grid', '署名の検証は、どこまで済んだか', {
      heads: ['項目', 'このサンプルでの状況', '本番で必要なもの'], widths: [280, 330, 334],
      rows: [['gear', '署名の設定', ['ok', '設定の確認だけ済み（鍵は読んでいない）'], '自社の証明書に合わせて書き換える'], ['box', '鍵を分ける流れ', ['ok', '練習用の署名で、最後まで通した'], '同じ流れを使う'], ['win', 'Windows 用の署名', ['none', '未検証'], 'コード署名証明書と jsign など'], ['laptop', 'Mac 用の署名と公証', ['none', '未検証'], 'Developer ID の証明書 2 種類と rcodesign など']] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['app-windows/', 'Windows 用のアプリ（Rust）'], ['app-macos/', 'Mac 用のアプリ（Swift）'], ['signing/', '署名の設定。鍵は含まない'], ['installer.ts', '両 OS 共通の定義']],
      steps: [['両 OS 用のアプリを作る', 'cargo-xwin / swift'], ['MSI を作る', 'kompou build'], ['署名するものを別の場所に渡す', 'kompou stage'], ['練習用の署名をする', 'kompou sign'], ['受け取って pkg を作る', 'kompou build --payload']],
      outputs: [['signboard.msi', 'Windows 用（未署名）'], ['signboard.pkg', 'Mac 用（中のアプリに練習用の署名）'], ['signboard.dmg', 'Mac 用のディスクイメージ']],
      checks: ['pkg に入れたあとも、アプリの署名が有効である', 'pkg から取り出したアプリが起動する', '本番用の署名の設定に、書き間違いがない'] }],
  },

  'installer-migration': {
    'who': ['who', '誰が引き継ぎ、誰が助かるか', {
      cols: [
        { org: 'ソフトウェアの提供会社', roles: [
          ['person', '前の担当者', 'いまのインストーラーを作った', '記憶ではなく、ファイルで引き継げる'],
          ['code', '新しい担当者', '作り方を引き継ぐ', '設定を読んで直せるようになる', 1],
          ['team', '製品の責任者', '製品を出し続ける', '特定の人や PC に頼らなくてよい', 1]] },
        { org: '顧客', roles: [['shield', '顧客の情シス', '新しい版に更新する', 'これまでと同じ手順で更新できる'], ['person', '利用者', '製品を使い続ける', '入れ直しの手間がない']] },
      ], edges: ['次の版を\n届ける'] }],
    'before-after': ['compare', '作り方の引き継ぎの、これまでとこれから', {
      before: { steps: [['box', 'いまの MSI', ''], ['stop', '設定が読めない', '作った人しか分からない', 1], ['gear', '一から書き直す', '漏れに気づきにくい', 1], ['win', '顧客の PC で更新', '失敗して気づくことも', 1]], result: '間違いが怖くて、古い仕組みを使い続けることになる' },
      after: { steps: [['box', 'いまの MSI', ''], ['file', '定義に変換する', '文字で読める'], ['look', '作り直して比べる', '違いを一覧で確かめる'], ['shield', '次の版を作る', '更新できるかを検査する']], result: '配布中の MSI から始めて、違いを確かめながら移せる' } }],
    'workflow': ['swim', '移行を進める順番', {
      lanes: [['code', '担当者'], ['laptop', '手元の PC'], ['win', '検証用の Windows']],
      steps: [[0, 'いまの MSI を用意', '配布中の本物の版'], [1, '定義に変換する', 'kompou import'], [1, '作り直して比べる', 'kompou diff'], [0, '違いと警告を見る', '1 件ずつ判断する'], [1, '次の版を作る', '更新できるかを検査'], [2, '更新を試す', '設定が残るか']] }],
    'identity': ['grid', '次の版で、変える番号と変えない番号', {
      heads: ['番号', '次の版でどうするか', '間違えると'], widths: [250, 360, 334],
      rows: [['key', 'upgradeCode\n（製品の系列）', ['ok', '変えない'], '別の製品とみなされ、二重に入る'], ['file', 'productCode\n（版ごとの番号）', ['part', '定義から消し、新しい番号にする'], '新しい版として更新できない'], ['clock', 'version\n（版）', ['part', '上げる'], '更新にならない']] }],
    'example/build': ['chain', 'サンプルの中で起きること', {
      nodes: [['box', '3.2.0 の MSI', '「いまの製品」の代わり'], ['file', '編集できる定義', 'installer.ts'], ['look', '作り直した 3.2.0', '元と違いなし（確認済み）'], ['shield', '3.3.0 の MSI', '更新の検査に合格', 'hi']],
      edges: ['変換\nimport', '作成\nbuild', '版を上げて作成'], note: '自分の MSI を渡して試すこともできます。違いが残った場合は、diff.txt に一覧が出ます。' }],
  },

  'java-app-packaging': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'アプリの提供側', roles: [
          ['code', 'Java の開発者', '業務アプリを作る', 'OS ごとの PC を用意しなくてよい', 1],
          ['chat', '問い合わせの窓口', '導入の質問に答える', 'Java の入れ方を案内しなくてよい', 1]] },
        { org: '利用する側', roles: [['cloud', '情シス', '社員の PC に配る', 'Java を別に管理しなくてよい'], ['person', '利用者', 'アプリを使う', 'Java を入れる作業がない']] },
      ], edges: ['Java 込みの\nインストーラー'] }],
    'before-after': ['compare', 'Java アプリを配るときの、これまでとこれから', {
      before: { steps: [['code', 'アプリを作る', 'どの OS でも動く'], ['win', 'Windows で作成', 'jpackage', 1], ['laptop', 'Mac で作成', 'jpackage をもう一度', 1], ['person', '利用者が入れる', '']], result: 'アプリは 1 つなのに、作成には配る先の OS がすべて必要' },
      after: { steps: [['code', 'アプリを作る', 'どの OS でも動く'], ['gear', '必要な Java だけを選ぶ', 'OS ごとに、同じ PC で'], ['box', '両 OS 分を作る', '1 台で'], ['person', '利用者が入れる', '']], result: '1 台で、Java 込みのインストーラーが両 OS 分そろう' } }],
    'workflow': ['swim', 'アプリを作ってから利用者に届くまで', {
      lanes: [['code', '開発者'], ['laptop', '作成用の PC 1 台'], ['person', '利用者']],
      steps: [[0, 'アプリを直す', 'Java のソース'], [1, 'アプリをまとめる', 'ledger.jar'], [1, '実行環境を作る', 'jlink を OS ごとに'], [1, 'インストーラーを作る', 'MSI、pkg、dmg'], [0, '実機で確かめる', 'Java のない PC で'], [2, '入れて使う', 'ledger コマンド']] }],
    'contents': ['nest', 'インストーラーの中身と、別に用意するもの', {
      cols: [
        { icon: 'win', title: 'Windows 用の MSI', note: 'Java がない PC でも動く', items: [['ledger.jar', '両 OS で同じアプリ', 'hi'], ['Windows 用の Java', '必要な部品だけ'], ['ledger.cmd', '起動用の短いスクリプト']] },
        { icon: 'laptop', title: 'Mac 用の pkg', note: 'Java がない Mac でも動く', items: [['ledger.jar', '両 OS で同じアプリ', 'hi'], ['Mac 用の Java', '必要な部品だけ'], ['ledger', '起動用の短いスクリプト']] },
        { icon: 'window', title: '画面のあるアプリでは', note: 'Kompou の外で用意する', items: [['起動用の exe や .app', 'jpackage は作るが、Kompou は作らない', 'no']] },
      ] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['src/', 'アプリのソース（Java）'], ['launcher/', '起動用のスクリプト'], ['JAVA_HOME', 'このマシンの JDK 25'], ['WINDOWS_JMODS', 'Windows 用の Java の部品']],
      steps: [['アプリを 1 つのファイルにする', 'javac / jar'], ['Mac 用の実行環境を作る', 'jlink'], ['Windows 用の実行環境を作る', 'jlink --module-path'], ['インストーラーを作る', 'kompou build']],
      outputs: [['ledger.msi', 'Windows 用'], ['ledger.pkg', 'Mac 用'], ['ledger.dmg', 'Mac 用のディスクイメージ']],
      checks: ['MSI に、アプリと Windows 用の java.exe が入っている', 'pkg から取り出した実行環境で、アプリが動く'] }],
  },

  'audio-plugin-release': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'プラグインのメーカー', roles: [
          ['code', 'プラグインの開発者', '各 OS でプラグインを作る', '置き場所を、形式ごとに調べなくてよい', 1],
          ['box', 'リリースの担当者', 'インストーラーを作る', '両 OS 分を 1 台で作れる', 1],
          ['chat', 'サポートの担当者', '導入の質問に答える', '入れる場所の間違いによる質問が減る']] },
        { org: '音楽を作る人', roles: [['music', '作曲家、エンジニア', '音楽制作ソフトで使う', 'フォルダーを探してコピーしなくてよい', 1], ['laptop', 'スタジオの管理者', '複数の PC に入れる', '同じインストーラーで、同じ場所に入る']] },
      ], edges: ['インストーラーを公開'] }],
    'before-after': ['compare', 'プラグインを届けるときの、これまでとこれから', {
      before: { steps: [['music', 'プラグインを作る', '各 OS で'], ['look', '置き場所を調べる', '形式と OS ごとに', 1], ['gear', 'OS ごとに作る', '別々の道具', 1], ['person', '利用者が入れる', '手でコピーする場合も', 1]], result: '場所を間違えると、音楽制作ソフトに出てこない' },
      after: { steps: [['music', 'プラグインを作る', '各 OS で'], ['file', '定義集を選ぶ', '正しい場所が入っている'], ['box', '両 OS 分を作る', '1 台で'], ['person', '利用者が入れる', '開くだけ']], result: 'プリセットも含めて、決まった場所に入る' } }],
    'workflow': ['swim', 'プラグインを作ってから使えるまで', {
      lanes: [['code', '開発者'], ['laptop', '作成用の PC 1 台'], ['music', '音楽を作る人']],
      steps: [[0, 'プラグインを作る', 'Windows と Mac で'], [0, '1 か所に集める', '署名もここで'], [1, 'インストーラーを作る', 'MSI、pkg、dmg'], [0, '実際のソフトで確認', '主要な制作ソフト'], [2, 'PC に入れる', ''], [2, '一覧に出てくる', '']] }],
    'example/locations': ['grid', 'プラグインが入る場所', {
      heads: ['中身', 'Windows での場所', 'Mac での場所'], widths: [200, 372, 372], mono: true,
      rows: [['music', 'VST3', 'C:\\Program Files\\Common Files\\VST3', '/Library/Audio/Plug-Ins/VST3'], ['music', 'CLAP', 'C:\\Program Files\\Common Files\\CLAP', ['none', 'このサンプルには含まない']], ['music', 'Audio Unit', ['none', 'Mac だけの形式'], '/Library/Audio/Plug-Ins/Components'], ['file', 'プリセット', 'C:\\ProgramData\\VST3 Presets\\', '/Library/Audio/Presets/']] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['make-dummy-plugins.sh', '形だけのプラグインを作る'], ['windows/installer.ts', '定義集から作った Windows 用の定義'], ['macos/installer.ts', '定義集から作った Mac 用の定義']],
      steps: [['ダミーのプラグインを用意する', '本物を使うときは行わない'], ['Windows 用を作る', 'kompou build --target msi'], ['Mac 用を作る', 'kompou build --target pkg / dmg']],
      outputs: [['example-synth.msi', 'Windows 用'], ['example-synth.pkg', 'Mac 用'], ['example-synth.dmg', 'Mac 用のディスクイメージ']],
      checks: ['プラグインとプリセットが、形式ごとの決まった場所に入っている'] }],
  },

  'windows-release-from-mac': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: '個人・小規模チーム', roles: [
          ['laptop', '開発者', 'Mac でプログラムを作る', 'Windows 機や VM に移らずに MSI を作れる', 1],
          ['box', 'リリースの担当者', 'Windows 版を公開する', 'リリースの作業が Mac 1 台で終わる', 1]] },
        { org: '受け取る側', roles: [['cloud', '企業の情シス', '社員の PC に配る', '一括で配りやすい MSI で受け取れる'], ['win', 'Windows の利用者', 'アプリを使う', 'インストーラーを開くだけで入る']] },
      ], edges: ['MSI を\n公開する'] }],
    'before-after': ['compare', 'Windows 版を出すときの、これまでとこれから', {
      before: { steps: [['laptop', 'Mac で開発する', ''], ['code', 'Windows 用にビルド', 'Mac でできる'], ['stop', 'Windows に移る', '実機か VM か CI', 1], ['box', 'MSI を作る', 'Windows 用の道具', 1], ['globe', '公開', '']], result: 'インストーラーを作る工程だけが、Windows に縛られている' },
      after: { steps: [['laptop', 'Mac で開発する', ''], ['code', 'Windows 用にビルド', 'cargo-xwin'], ['box', '同じ Mac で MSI を作る', 'Kompou'], ['globe', '公開', '']], result: 'ビルドから MSI の作成まで、Mac だけで終わる' } }],
    'workflow': ['swim', 'コードを直してから公開するまで', {
      lanes: [['person', '開発者'], ['laptop', 'Mac 1 台'], ['win', '検証用の Windows']],
      steps: [[0, 'コードを直す', ''], [1, 'Windows 用にビルド', 'cargo xwin build'], [1, 'MSI を作る', 'kompou build'], [1, '前の版と比べる', '更新できるかを検査'], [2, '動作を確かめる', '導入、更新、削除'], [0, '署名して公開する', '']] }],
    'example/upgrade-check': ['chain', '前の版から更新できるかを、作るときに確かめる', {
      nodes: [['box', '1.0.0', '公開済みの版'], ['gear', '1.1.0 を作る', 'kompou build --baseline']], edges: ['比べる'],
      branches: [{ label: '警告なし', node: ['shield', '公開に進む', '組み合わせの検査に合格', 'hi'] }, { label: '警告あり', node: ['look', '直してから作り直す', '理由と直し方が表示される', 'no'] }],
      note: '警告が出ても MSI は作られます。公開の前に、警告がないことを確かめてください。検査するのは番号や部品の組み合わせなので、実機での更新の確認は別に必要です。' }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['app/', 'コマンド greet のソース（Rust）'], ['installer.ts', '置き場所と PATH の定義'], ['assets/license.txt', '画面に出す使用許諾']],
      steps: [['Windows 用の greet.exe を作る', 'cargo xwin build'], ['1.0.0 の MSI を作る', 'kompou build'], ['1.1.0 を作り、1.0.0 と比べる', 'kompou build --baseline'], ['画面を画像にする', 'kompou preview']],
      outputs: [['greet-1.0.0-x64.msi', '最初の版'], ['greet-1.1.0-x64.msi', '次の版'], ['preview/', 'インストーラーの画面の画像']],
      checks: ['greet.exe が、決めた場所に入っている', '1.1.0 が、1.0.0 からの更新の検査に合格する'] }],
  },

  'tauri-app-release': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'Tauri アプリの開発チーム', roles: [
          ['laptop', '開発者', 'Mac でアプリを作る', 'アプリの作り方を変えずに、MSI を足せる', 1],
          ['chat', '営業の担当者', '企業からの要望を受ける', '「MSI で欲しい」という要望に応えられる', 1]] },
        { org: '受け取る企業', roles: [['cloud', '情シス', '社員の PC に配る', '使い慣れた MSI で一括配布できる'], ['win', '社員', 'アプリを使う', '自分で入れる作業がない']] },
      ], edges: ['MSI を\n渡す'] }],
    'before-after': ['compare', '企業向けの Windows 版の、これまでとこれから', {
      before: { steps: [['laptop', 'Mac で開発する', ''], ['stop', 'Windows に移る', '実機か VM か CI', 1], ['box', 'Tauri で MSI を作る', 'Windows だけの機能', 1], ['cloud', '企業に渡す', '']], result: 'MSI のためだけに、Windows の環境が必要になる' },
      after: { steps: [['laptop', 'Mac で開発する', ''], ['code', 'Tauri でビルド', 'インストーラーは作らない'], ['box', 'Kompou で MSI を作る', '同じ Mac で'], ['cloud', '企業に渡す', '']], result: 'アプリの作り方は変えずに、最後の工程だけを置き換える' } }],
    'workflow': ['swim', 'アプリを直してから企業に届くまで', {
      lanes: [['person', '開発者'], ['laptop', 'Mac 1 台'], ['win', '検証用の Windows']],
      steps: [[0, 'アプリを直す', ''], [1, 'Windows 版を作る', 'cargo-xwin'], [1, 'Mac 版を作る', 'Intel と Apple シリコン'], [1, 'インストーラーを作る', 'MSI、pkg、dmg'], [2, '動作を確かめる', '画面が出るか'], [0, '署名して渡す', '']] }],
    'formats': ['grid', 'Mac だけで作れる形式', {
      heads: ['形式', 'Tauri だけ', 'Kompou を足すと'], widths: [300, 322, 322],
      rows: [['window', 'setup.exe\n（個人が入れる用途）', ['ok', '作れる'], ['ok', '作れる（Tauri の機能のまま）']], ['box', 'MSI\n（企業の一括配布）', ['no', '作れない。Windows が必要'], ['ok', '作れる']], ['laptop', 'Mac 用の pkg', ['none', 'このサンプルでは使っていない'], ['ok', '作れる']]],
      note: 'setup.exe で足りる場合は、Kompou は要りません。MSI が必要なときに効果があります。' }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['src-tauri/', 'アプリの本体（Rust）'], ['ui/', 'アプリの画面（HTML）'], ['installer.ts', '両 OS 共通の定義']],
      steps: [['Windows 版を作る', 'cargo tauri build --no-bundle'], ['Mac 版を作る', 'cargo tauri build --bundles app'], ['インストーラーを作る', 'kompou build']],
      outputs: [['memo.msi', 'Windows 用'], ['memo.pkg', 'Mac 用'], ['memo.dmg', 'Mac 用のディスクイメージ']],
      checks: ['Memo.exe と Memo.app が、決めた場所に入っている', 'Mac 版が、Intel と Apple シリコンの両方に対応している'] }],
  },

  'rust-gui-release': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: '個人・小規模チーム', roles: [['code', 'Rust の開発者', '画面のあるアプリを作る', 'OS ごとの道具を覚えなくてよい', 1], ['box', 'リリースの担当者', '両 OS 向けに公開する', '1 つの定義を直すだけで済む']] },
        { org: '利用者', roles: [['win', 'Windows の利用者', 'アプリを使う', 'ほかのアプリと同じ手順で入れられる', 1], ['laptop', 'Mac の利用者', 'アプリを使う', 'アプリケーションフォルダーに正しく入る']] },
      ], edges: ['MSI と pkg を公開'] }],
    'before-after': ['compare', '画面のあるアプリを届けるときの、これまでとこれから', {
      before: { steps: [['code', 'アプリを作る', ''], ['look', '道具を探す', 'OS ごとに別', 1], ['gear', '設定を 2 通り書く', '', 1], ['file', 'zip で渡すことも', '入れ方が伝わりにくい', 1]], result: 'アプリはできているのに、届ける形にするところで止まる' },
      after: { steps: [['code', 'アプリを作る', ''], ['laptop', '両 OS 用にビルド', 'Mac だけで'], ['box', 'インストーラーを作る', '1 つの定義から'], ['globe', '公開', '']], result: 'Tauri を使わなくても、両 OS のインストーラーがそろう' } }],
    'workflow': ['swim', 'コードを直してから公開するまで', {
      lanes: [['person', '開発者'], ['laptop', 'Mac 1 台'], ['win', '検証用の Windows']],
      steps: [[0, 'コードを直す', ''], [1, 'Windows 版を作る', 'cargo-xwin'], [1, 'Mac 版を組み立てる', '.app にまとめる'], [1, 'インストーラーを作る', 'MSI、pkg、dmg'], [2, '動作を確かめる', '画面が出るか'], [0, '署名して公開する', '']] }],
    'libraries': ['grid', '使っている画面ライブラリごとの結果', {
      heads: ['ライブラリ', 'Mac だけで Windows 版を作れるか', '確かめた範囲'], widths: [240, 390, 314],
      rows: [['window', 'egui / eframe', ['ok', '作れる'], 'MSI の作成まで（このサンプル）'], ['window', 'Iced', ['ok', '作れる'], 'Windows 用のビルドまで'], ['window', 'GPUI', ['no', '配布用は作れない。Windows での作業が一部必要'], '開発用のビルドは成功、配布用は失敗'], ['window', 'Slint', ['none', '未検証'], '-']] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['app/', 'アプリのソース（Rust と egui）'], ['Info.plist', 'Mac アプリの名前と版'], ['installer.ts', '両 OS 共通の定義']],
      steps: [['Windows 版を作る', 'cargo xwin build'], ['Mac 版を 2 種類作る', 'cargo build'], ['1 つの .app に組み立てる', 'lipo'], ['インストーラーを作る', 'kompou build']],
      outputs: [['palette.msi', 'Windows 用'], ['palette.pkg', 'Mac 用'], ['palette.dmg', 'Mac 用のディスクイメージ']],
      checks: ['アプリが、MSI と pkg の決めた場所に入っている', 'Mac 版が両方の CPU に対応し、版の番号を答える'] }],
  },

  'game-release': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'ゲームを作る側', roles: [
          ['code', 'ゲームの開発者', 'ゲームを作り、自分で配る', 'Mac 1 台で、両 OS のインストーラーまで作れる', 1],
          ['box', 'リリースの担当者', '両 OS 向けに公開する', 'エンジンが違っても、同じ形の定義で済む']] },
        { org: '遊ぶ側、使う側', roles: [
          ['person', 'ゲームを遊ぶ人', '自社サイトなどから入手する', 'zip を展開せず、開くだけで入れられる', 1],
          ['shield', '学校や会社の情シス', '教材や研修のゲームを配る', 'MSI や pkg として一括で配れる']] },
      ], edges: ['MSI と pkg を配る'] }],
    'before-after': ['compare', 'ゲームを届けるときの、これまでとこれから', {
      before: { steps: [['window', 'ゲームを作る', ''], ['file', 'zip にまとめる', 'exe と DLL を一緒に'], ['person', '利用者が展開する', '一部だけ取り出すと動かない', 1], ['look', '起動するものを探す', 'メニューには出てこない', 1]], result: 'ゲームはできているのに、遊び始める前でつまずく' },
      after: { steps: [['window', 'ゲームを作る', ''], ['laptop', '両 OS 用にそろえる', 'Mac だけで'], ['box', 'インストーラーを作る', 'フォルダーをそのまま入れる'], ['person', '利用者が入れる', '決まった場所に、全部入る']], result: 'ファイルが多いゲームも、1 つのインストーラーで届く' } }],
    'workflow': ['swim', 'ゲームを直してから公開するまで', {
      lanes: [['person', '開発者'], ['laptop', 'Mac 1 台'], ['win', '検証用の Windows']],
      steps: [[0, 'ゲームを直す', ''], [1, '両 OS 用にそろえる', 'ビルド、または組み込み'], [1, 'インストーラーを作る', 'MSI、pkg、dmg'], [1, 'Mac 版の画面を確かめる', '自己診断で起動'], [2, '動作を確かめる', '導入、起動、削除'], [0, '署名して公開する', '']] }],
    'engines': ['grid', 'ゲームエンジンごとの、中身の違い', {
      heads: ['エンジン', 'インストーラーに入れるもの', '確かめた範囲'], widths: [220, 410, 314],
      rows: [['code', 'Ebitengine（Go）', 'ほぼ exe 1 つ。使用許諾の文書を添える', ['ok', '両 OS の作成と、Mac での起動']], ['code', 'tetra3d（Go）', '3D と音が加わっても、ほぼ exe 1 つ', ['ok', '両 OS の作成と、Mac での起動']], ['window', 'LÖVE（Lua）', 'exe と DLL など。Mac 版は 174 個のファイルとリンク', ['ok', '両 OS の作成と、Mac での起動']], ['window', 'Godot', 'exe と、ゲームのデータ', ['none', '未検証']]] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['ebitengine/', 'StarGo のソース（Go）'], ['tetra3d/', 'StarTetra のソース（Go）'], ['love/game/', 'StarLua のソース（Lua）'], ['LÖVE の配布物', '公式の zip を取得する'], ['installer.ts', 'ゲームごとに 1 つ']],
      steps: [['Go の 2 つをビルドする', 'go build'], ['StarLua を組み立てる', 'LÖVE にゲームを組み込む'], ['インストーラーを作る', 'kompou build'], ['取り出して起動する', '--selftest']],
      outputs: [['StarGo-1.0.0.*', 'MSI、pkg、dmg'], ['StarTetra-1.0.0.*', 'MSI、pkg、dmg'], ['StarLua-1.0.0.*', 'MSI、pkg、dmg']],
      checks: ['ゲームと DLL が、決めた場所に入っている', 'pkg から取り出した 3 つのゲームが、Mac で画面を出す'] }],
  },

  'js-cli-release': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'ツールを作るチーム', roles: [['code', 'JavaScript の開発者', 'ツールを作る', '使い慣れた言語のまま、広く配れる', 1], ['chat', '社内の窓口', '導入を手伝う', 'Node.js の入れ方を案内しなくてよい', 1]] },
        { org: '使う人たち', roles: [['cloud', '情シス', 'PC へのソフトの導入を管理する', 'MSI や pkg として一括で配れる'], ['person', '開発者以外の社員', 'ツールで作業する', 'インストーラーを開くだけで使える', 1]] },
      ], edges: ['土台ごと\n1 つにして配る'] }],
    'before-after': ['compare', 'ツールを使い始めるまでの、これまでとこれから', {
      before: { steps: [['person', '使いたい人', ''], ['stop', 'Node.js を入れる', '権限がないことも', 1], ['code', 'npm install', '開発者向けの操作', 1], ['gear', '版を合わせる', '違うと動かないことも', 1], ['window', '使える', '']], result: '開発者以外の人は、使い始める前に止まってしまう' },
      after: { steps: [['person', '使いたい人', ''], ['box', 'インストーラーを開く', 'または情シスが配る'], ['window', '使える', '']], result: '土台が中に入っているので、準備がいらない' } }],
    'workflow': ['swim', 'ツールを直してから届くまで', {
      lanes: [['code', '開発者'], ['laptop', '作成用の PC 1 台'], ['person', '使う人']],
      steps: [[0, 'ツールを直す', 'TypeScript'], [1, 'テストする', 'deno test'], [1, '1 つのファイルにする', 'deno compile'], [1, 'インストーラーを作る', 'MSI、pkg、dmg'], [0, '実機で確かめる', ''], [2, '入れて使う', 'csvstat']] }],
    'choice': ['ladder', 'この方法が向いているか', {
      questions: [['使う人は、全員が開発者ですか', 'code', 'npm のままで十分', '利用者の PC に Node.js があるなら、インストーラーは要らない'], ['Node.js 専用の部品を使っていますか', 'look', '先に、まとめられるかを試す', 'そのままでは動かないことがある'], ['ファイルの大きさに制限がありますか', 'file', '大きさを確かめてから決める', '土台を含むので、小さなツールでも約 30 MB になった（サンプルの実測）']],
      last: ['box', 'この方法が向いている', '開発者以外の人や、会社の多くの PC に配る場合に効果がある'] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['main.ts', 'CSV を集計するツール'], ['main_test.ts', '動作を確かめるテスト'], ['installer.ts', '両 OS 共通の定義']],
      steps: [['テストを通す', 'deno test'], ['Windows 用と Mac 用の実行ファイルを作る', 'deno compile --target'], ['インストーラーを作る', 'kompou build']],
      outputs: [['csvstat.msi', 'Windows 用'], ['csvstat.pkg', 'Mac 用（Apple シリコン）'], ['csvstat.dmg', 'Mac 用のディスクイメージ']],
      checks: ['ツールが、MSI と pkg の決めた場所に入っている', 'pkg から取り出したツールが、CSV を集計する'] }],
  },

  'ai-built-tools': {
    'who': ['who', '誰が作り、誰が助かるか', {
      cols: [
        { org: 'ツールを作る人', roles: [['person', '現場の担当者', 'AI と一緒にツールを作る', '配り方を調べずに、渡せる形にできる', 1], ['ai', 'AI エージェント', '手順書に沿って作業する', '進め方と、止まるべき点が分かる']] },
        { org: '情シス', roles: [['shield', '確認の担当者', '中身と署名を確かめる', '誰の、どの版のツールかを把握できる']] },
        { org: '社内のほかの人', roles: [['team', '同じ仕事の人たち', 'ツールを使う', '一人の工夫を、全員で使える', 1]] },
      ], edges: ['確認を\n頼む', '確認後に\n配る'] }],
    'before-after': ['compare', 'AI で作ったツールを渡すときの、これまでとこれから', {
      before: { steps: [['ai', 'ツールができる', '短い時間で'], ['look', '配り方を調べる', 'OS ごとに違う', 1], ['stop', 'ここで止まる', '別の知識が必要', 1]], result: '便利なツールが、作った人の PC だけで動いている' },
      after: { steps: [['ai', 'ツールができる', '短い時間で'], ['box', '1 コマンドで作成', 'MSI、pkg、dmg'], ['shield', '人が確かめて署名', ''], ['team', 'みんなが使う', '']], result: '作ったツールが、ほかの人に渡せる形になる' } }],
    'workflow': ['swim', '「インストーラーも作って」と頼んでから', {
      lanes: [['person', '作った人'], ['ai', 'AI エージェント'], ['shield', '確認の担当者']],
      steps: [[0, 'AI に頼む', ''], [1, '手順書を読む', 'AGENTS.md'], [0, '会社名などを答える', '最初の 1 回だけ'], [1, '3 つの形式を作る', 'to-installer.sh'], [2, '中身を確かめる', '署名するかを決める'], [0, 'ほかの人に渡す', '']] }],
    'roles': ['nest', '人が決めること、AI に任せること', {
      cols: [
        { icon: 'person', title: '人が決める', note: '任せてはいけないこと', kind: 'hi', items: [['会社名と識別子', '公開後は変えられない', 'hi'], ['署名をするか', '会社の名前で配ることになる', 'hi'], ['配ってよい中身か', 'AI が作った部分も確かめる', 'hi']] },
        { icon: 'ai', title: 'AI に任せる', note: '手順書に沿って行うこと', items: [['番号の作成と記録', '最初の 1 回だけ'], ['作成の実行', 'エラーの案内に沿って直す'], ['入る場所の報告', '未検証の点も伝える']] },
        { icon: 'gear', title: 'Kompou が行う', note: '毎回、同じ結果になること', items: [['MSI / pkg / dmg の作成', '1 つの定義から'], ['書き間違いの指摘', '直し方も表示する']] },
      ] }],
    'example/build': ['pipe', 'サンプルの中で起きること', {
      inputs: [['rust-tool/', 'Rust のツール todo-count'], ['go-tool/', 'Go のツール slugify'], ['to-installer.sh', '1 コマンドで作る試作']],
      steps: [['言語を見分け、名前と版を読む', 'Cargo.toml / kompou.json'], ['Windows 用と Mac 用を作る', 'cargo / go build'], ['インストーラーを作る', 'kompou build']],
      outputs: [['todo-count-1.0.0.*', 'MSI、pkg、dmg'], ['slugify-1.0.0.*', 'MSI、pkg、dmg']],
      checks: ['ツールが、決めた場所に入っている', 'pkg から取り出した 2 つのツールが動く'] }],
  },
};

// 一覧ページ（ルートの README）の図
export const root = {
  'both-ways': ['hub', 'どの PC からでも、Windows 用と Mac 用の両方を作れる', {
    hosts: [['win', 'Windows だけ', 'Mac の実機も VM もいらない'], ['laptop', 'Mac だけ', 'Windows の実機も VM もいらない'], ['ci', 'Linux だけ（CI など）', 'どちらの実機も VM もいらない']],
    center: ['box', 'Kompou', '定義は 1 つ'], outs: [['win', 'Windows 用', 'MSI'], ['laptop', 'Mac 用', 'pkg / dmg']],
    note: 'いらなくなるのは、インストーラーを作るための実機と VM です。配る前の動作確認には、配る先の OS の実機か VM、CI を使います。' }],
  'overview': ['chain', 'Kompou が引き受けるところ', {
    nodes: [['file', '配りたいもの', 'アプリ、設定、フォント、社内ツールなど'], ['code', '1 つの定義', '名前、版、置き場所を書く'], ['box', 'MSI / pkg / dmg', '1 台の PC で両 OS 分を作る', 'hi'], ['team', '受け取る人', 'いつもの手順で入れる']],
    edges: ['まとめる', 'Kompou が作る', '署名して配る'], note: '署名には、お客様の証明書と専用の道具を使います。実際の Windows や Mac での動作確認も必要です。' }],
  'who': ['nest', '立場ごとの、役に立つユースケース', {
    cols: [
      { icon: 'shield', title: '企業の情シス', note: 'ソフトを選び、配る人', items: [['MDM で配布するパッケージを作る', 'Mac なしで pkg を作れる'], ['社内ツールや設定を配る', 'Windows だけで Mac 用も'], ['届いた MSI を、入れる前に調べる', '前の版との違いも分かる']] },
      { icon: 'team', title: 'ソフトの提供企業', note: '製品を作り、届ける人', kind: 'hi', items: [['エージェントを顧客に配布する', '顧客ごとにまとめて作る'], ['CI の runner をまとめる', '高い単価の時間を減らす'], ['ビルドとパッケージングを分ける', '鍵を 1 か所に'], ['いまの MSI の作り方を移行する', '配布中の MSI から始める'], ['Java アプリを配る', 'Java 込みで 1 台から'], ['オーディオプラグインを配る', '正しい場所に入る']] },
      { icon: 'laptop', title: '個人・小規模チーム', note: '少人数で作り、届ける人', items: [['Mac だけで Windows 版を出す', 'Windows 機が要らない'], ['Tauri アプリに MSI を足す', '企業の要望に応える'], ['純 Rust の GUI アプリを配る', '1 つの定義で両 OS'], ['ゲームを配る', 'ファイルが多くても 1 つに'], ['JavaScript の CLI を配る', 'Node.js が要らない'], ['AI で作ったツールを配る', '1 コマンドの試作']] },
    ] }],
};

// ページの表紙の絵。items を箱に入れると outs になる。badge は箱に添える印。
// aria は読み上げ用の説明で、省くと「items を Kompou に渡すと outs ができる」になる
const WIN = ['win', 'Windows 用', 'MSI'], MAC = ['laptop', 'Mac 用', 'pkg / dmg'];
export const covers = {
  report: { items: [['code', '15 件のサンプル'], ['laptop', 'Mac 1 台']], badge: 'look', outs: [['file', '作成と中身の', '検証の記録'], ['clock', 'これから確かめる', '未検証の項目']], aria: '15 件のサンプルを Mac 1 台でビルドし、検証の記録と、未検証の項目をまとめた' },
  findings: { items: [['file', '企画書'], ['laptop', '実際の動作'], ['globe', '公式の文書']], badge: 'look', outs: [['box', 'Kompou の', '実際の仕様'], ['file', '食い違いと', '修正案']], aria: '企画書を、実際の動作と公式の文書に照らし、Kompou の実際の仕様と、食い違いの修正案をまとめた' },
  proposals: { items: [['code', '14 件のサンプル'], ['chat', '困った点']], badge: 'gear', outs: [['look', '分かったこと', '足りない機能'], ['file', 'Issue にできる', '改善案']], aria: '14 件のサンプルを作って困った点から、足りない機能と改善案をまとめた' },
  setup: { items: [['box', 'Kompou'], ['look', 'jq'], ['code', 'サンプル']], badge: 'gear', outs: [['ci', '15 件を', 'まとめてビルド'], ['win', '検証用の端末で', '実機の確認']], aria: 'Kompou、jq、サンプルを用意して、まとめてビルドし、検証用の端末で確認する' },
  root: { items: [['code', 'アプリ'], ['gear', '設定'], ['font', 'フォント'], ['file', '証明書']], outs: [WIN, MAC] },
  'it-admin-mdm-packaging': { items: [['window', '他社のアプリ'], ['gear', '会社の設定']], badge: 'cloud', outs: [WIN, MAC] },
  'internal-tools-and-configs': { items: [['globe', 'VPN 設定'], ['shield', '証明書'], ['font', 'フォント'], ['code', '社内ツール']], outs: [WIN, MAC] },
  'msi-inspection': { items: [['box', '届いた MSI'], ['clock', '前の版']], badge: 'look', outs: [['file', '報告書', '入るもの'], ['look', '前の版との比較', '増えた点']] },
  'saas-agent-distribution': { items: [['gear', 'エージェント'], ['team', '顧客 A の設定'], ['team', '顧客 B の設定']], outs: [['win', '顧客ごとの', 'MSI'], ['laptop', '顧客ごとの', 'pkg']] },
  'ci-runner-consolidation': { items: [['win', 'Windows 版'], ['laptop', 'Mac 版']], badge: 'ci', outs: [WIN, MAC] },
  'split-build-and-packaging': { items: [['win', 'Windows 版'], ['key', '署名'], ['laptop', 'Mac 版']], outs: [WIN, MAC] },
  'installer-migration': { items: [['box', '配布中の MSI']], badge: 'gear', outs: [['code', '編集できる', '定義'], ['win', '次の版の', 'MSI']] },
  'java-app-packaging': { items: [['code', 'Java アプリ'], ['gear', 'Java の実行環境']], outs: [WIN, MAC] },
  'audio-plugin-release': { items: [['music', 'VST3'], ['music', 'CLAP'], ['music', 'Audio Unit'], ['file', 'プリセット']], outs: [WIN, MAC] },
  'windows-release-from-mac': { items: [['code', 'プログラム'], ['gear', 'PATH の設定'], ['file', '使用許諾']], badge: 'laptop', outs: [WIN] },
  'tauri-app-release': { items: [['window', 'Tauri アプリ'], ['code', '1 つの定義']], badge: 'laptop', outs: [WIN, MAC] },
  'rust-gui-release': { items: [['window', 'Rust のアプリ'], ['code', '1 つの定義']], outs: [WIN, MAC] },
  'game-release': { items: [['window', 'ゲーム'], ['gear', 'エンジンの部品'], ['file', '使用許諾']], outs: [WIN, MAC] },
  'js-cli-release': { items: [['code', 'JavaScript'], ['gear', '実行の仕組み']], outs: [WIN, MAC] },
  'ai-built-tools': { items: [['code', 'ツールのフォルダー'], ['file', 'AI への手順書']], badge: 'ai', outs: [WIN, MAC] },
};
