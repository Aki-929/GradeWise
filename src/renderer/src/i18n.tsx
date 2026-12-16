import { createContext, useContext } from 'react'
import type { Language } from '../../shared/storage'

export const LanguageContext = createContext<Language>('en')
const zh: Record<string, string> = {
  'MY COURSES': '我的课程', 'My Courses': '我的课程', 'Add Course': '添加课程',
  '+ Add Course': '+ 添加课程', 'No courses yet': '暂无课程',
  'Create your first course to calculate your grades.': '添加第一门课程，开始计算成绩。',
  '+ Add Your First Course': '+ 添加第一门课程',
  'ESTIMATED UC GPA': '预估 UC GPA', 'graded units': '计入 GPA 的学分', 'courses counted': '门课程计入',
  'Units': '学分', 'Letter Grade': '字母等级', 'Edit Course': '编辑课程', 'Delete Course': '删除课程',
  'Delete this course?': '确定删除这门课程及其全部成绩吗？',
  'FINAL GRADE': '最终成绩', 'CURRENT GRADE': '当前成绩', 'of category weight graded': '类别权重已有成绩',
  'Enter your scores and click Calculate Grade.': '请输入成绩，然后点击计算成绩。',
  'P/NP · Excluded from UC GPA': 'P/NP · 不计入 UC GPA', 'Calculate Grade': '计算成绩',
  'Course Name': '课程名称', 'Course Units': '课程学分', 'Pass / No Pass': '通过 / 未通过',
  'Exclude from GPA calculation.': '不计入 GPA 计算。', 'Cancel': '取消', 'Save Changes': '保存修改',
  'Settings': '设置', 'Language': '语言', 'Privacy & Data': '隐私与数据',
  'Saved locally': '已保存至本机', 'Saving…': '正在保存…', 'Save failed': '保存失败',
  'Retry Save': '重试保存', 'No account or cloud storage.': '无需账号，不使用云端存储。',
  'Your course data is stored on this device.': '课程与成绩数据仅保存在本机。',
  'Reset All Data': '重置全部数据',
  'Delete all courses, grades, GPA data and settings? This cannot be undone.': '确定删除全部课程、成绩、GPA 数据和设置吗？此操作无法撤销。',
  'Reset failed. Please try again.': '重置失败，请重试。',
  'Unable to load saved data. Nothing has been overwritten.': '无法读取已保存的数据，原文件未被覆盖。',
  'Retry': '重试', 'Loading…': '正在加载…',
  'Grade Cutoffs': '成绩分界线', 'Customize the minimum percentage required for each letter grade.': '设置每个字母等级所需的最低百分比。',
  'Valid grading scale': '评分标准有效', 'Invalid grading scale': '评分标准无效',
  'Restore Defaults': '恢复默认值',
  'Cutoffs must be between 0 and 100 and strictly decrease from A+ to F.': '分界线必须在 0 至 100 之间，并从 A+ 至 F 严格递减。',
  'Grade Categories': '成绩类别', 'Category Name': '类别名称', 'Weight (%)': '权重 (%)',
  'New Category': '新类别', 'No categories yet. Add a category to begin.': '暂无类别，请先添加一个类别。',
  '+ Add Category': '+ 添加类别', 'Total Weight': '总权重',
  'Category weights are valid.': '类别权重有效。',
  'Category weights must add up to 100%, with valid names and weights.': '类别名称与权重必须有效，且权重总和必须为 100%。',
  'Delete this category and all its assignments?': '确定删除此类别及其全部作业吗？',
  'Assignment': '作业名称', 'Earned': '得分', 'Possible': '满分', 'N/A': '未完成',
  'New Assignment': '新作业', 'No assignments yet.': '暂无作业。',
  '+ Add Assignment': '+ 添加作业', 'Category Average': '类别平均分',
  'ungraded assignments skipped': '项未完成作业已跳过',
  'No completed assignments.': '暂无已完成作业。',
  'Enter valid scores or enable N/A.': '请输入有效成绩，或开启未完成开关。',
  'Please fix the grade cutoffs.': '请修正成绩分界线。',
  'Add at least one category.': '请至少添加一个成绩类别。',
  'Please check category names and weights.': '请检查类别名称及权重。',
  'Category weights must add up to 100%.': '类别权重总和必须为 100%。',
  'No completed assignments yet.': '暂无已完成作业。',
  'e.g. Homework': '例如：作业',
  'Enable': '启用', 'Not completed': '未完成', 'Delete': '删除', 'Delete category': '删除类别',
  'Save status': '保存状态'
}

export function useText(): (value: string) => string {
  const language = useContext(LanguageContext)
  return (value) => {
    if (language === 'en') return value
    if (value.startsWith('Please check assignments in ')) {
      return '请检查类别“' + value.slice(28).replace(/\.$/, '') + '”中的作业。'
    }
    return zh[value] ?? value
  }
}
