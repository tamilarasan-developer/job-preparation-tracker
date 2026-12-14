from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import (
    DailyStudyPlan,
    Mistake,
    MonthlyAssessment,
    PersonalNote,
    ProjectTask,
    RevisionTask,
    StudyTask,
    Subject,
    TaskCompletion,
    Topic,
    User,
    WeeklyAssessment,
)

admin.site.register(User, UserAdmin)
admin.site.register(Subject)
admin.site.register(Topic)
admin.site.register(DailyStudyPlan)
admin.site.register(StudyTask)
admin.site.register(TaskCompletion)
admin.site.register(RevisionTask)
admin.site.register(WeeklyAssessment)
admin.site.register(MonthlyAssessment)
admin.site.register(Mistake)
admin.site.register(PersonalNote)
admin.site.register(ProjectTask)
