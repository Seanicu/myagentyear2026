// Classify the recorded invocation only. Never inspect or persist arguments or custom tool names.
const tools = {
  shell: [
    '执行命令',
    'Shell',
    /^(?:bash|shell|shell_command|exec_command|run_shell_command|terminal|run_command)$/,
  ],
  edit: [
    '编辑文件',
    'Edit files',
    /^(?:apply_patch|edit|write|multiedit|notebookedit|write_file|edit_file|patch|replace)$/,
  ],
  read: ['读取文件', 'Read files', /^(?:read|read_file|read_many_files|view_image|list_directory|ls)$/],
  find: ['查找文件与内容', 'Find in files', /^(?:grep|glob|search_file_content|list_files|find_files)$/],
  web: [
    '搜索与浏览网页',
    'Browse the web',
    /^(?:web_search_call|web_search|websearch|web_fetch|webfetch|google_web_search|web__run)$/,
  ],
  delegate: ['分派任务', 'Delegate', /^(?:agent|task|spawn_agent)$/],
  script: ['运行脚本', 'Run scripts', /^(?:exec|js|mcp__node_repl__js)$/],
  wait: ['等待与进程交互', 'Wait & interact', /^(?:sleep|wait|wait_agent|write_stdin)$/],
  coordinate: [
    '协调与确认',
    'Coordination',
    /^(?:send_message|send_message_to_user_async|request_user_input_async|request_user_input|update_plan|close_agent)$/,
  ],
  browser: ['操作浏览器', 'Browser interaction', /^(?:mcp__cua_repl__js|mcp__browser__.*)$/],
  other: ['其他调用', 'Other', /.*/],
};
function category(name) {
  const key = name.toLowerCase().replace(/^functions\./, '');
  return Object.keys(tools).find((id) => tools[id][2].test(key));
}
module.exports = { tools, category };
